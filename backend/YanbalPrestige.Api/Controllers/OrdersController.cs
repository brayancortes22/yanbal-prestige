using YanbalPrestige.Api.Services.Interfaces;
using YanbalPrestige.Api.Services.Implementations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Enums;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.DTOs;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private static readonly SemaphoreSlim InvoiceLock = new(1, 1);

    private static readonly HashSet<string> AllowedPaymentStatuses =
        new(StringComparer.OrdinalIgnoreCase) { "pendiente", "abono", "pagado", "anulada" };

    private static readonly HashSet<string> AllowedDeliveryStatuses =
        new(StringComparer.OrdinalIgnoreCase) { "preparacion", "camino", "entregado", "cancelado" };

    private static readonly HashSet<string> AllowedPaymentMethods =
        new(StringComparer.OrdinalIgnoreCase)
        {
            "efectivo", "transferencia", "nequi", "daviplata", "tarjeta", "otro", "reembolso"
        };

    private readonly AppDbContext _db;
    private readonly IAuditService _audit;

    public OrdersController(AppDbContext db, IAuditService audit)
    {
        _db = db;
        _audit = audit;
    }

    private string CurrentUserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;

    private bool IsDirector => User.IsInRole(AuthRoles.Director) || User.IsInRole(AuthRoles.Developer);

    /// <summary>La asistente administrativa también supervisa las ventas.</summary>
    private bool IsAdmin => IsDirector || User.IsInRole(AuthRoles.Assistant);

    private bool IsLeader => User.IsInRole(AuthRoles.Leader);

    /// <summary>Ids de las consultoras que reportan al líder autenticado.</summary>
    private async Task<List<string>> GetTeamIdsAsync()
    {
        var leaderId = CurrentUserId;
        return await _db.Users.AsNoTracking()
            .Where(u => u.LeaderId == leaderId)
            .Select(u => u.Id)
            .ToListAsync();
    }

    /// <summary>
    /// Valida si el usuario actual puede operar sobre un pedido.
    /// Directora: todo. Líder: su equipo. Consultora: solo lo propio.
    /// </summary>
    private async Task<bool> CanAccessOrderAsync(Order order)
    {
        if (IsAdmin) return true;
        if (order.ConsultantId == CurrentUserId) return true;
        if (!IsLeader) return false;

        var teamIds = await GetTeamIdsAsync();
        return teamIds.Contains(order.ConsultantId);
    }

    /// <summary>
    /// Decide a quién pertenece la venta. Una consultora/líder solo puede
    /// vender a su propio nombre; la administración puede asignar; el
    /// autopedido público usa la consultora activa por defecto.
    /// </summary>
    private async Task<ZoneOrderAssignmentHelper.ZoneAssignmentResult> ResolveConsultantAsync(CreateOrderDto dto, bool isWebOrder)
    {
        if (!isWebOrder && (User.IsInRole(AuthRoles.Consultant) || User.IsInRole(AuthRoles.Leader)))
        {
            var self = await _db.Users.AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == CurrentUserId && u.IsActive);
            return new ZoneOrderAssignmentHelper.ZoneAssignmentResult(self, null, self?.Phone, false, "venta_directa");
        }

        if (!isWebOrder && IsAdmin && !string.IsNullOrWhiteSpace(dto.ConsultantId))
        {
            var chosen = await _db.Users.AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == dto.ConsultantId && u.IsActive &&
                    (u.Role == UserRole.Consultant ||
                     u.Role == UserRole.Leader ||
                     u.Role == UserRole.Director));
            if (chosen != null)
                return new ZoneOrderAssignmentHelper.ZoneAssignmentResult(chosen, null, chosen.Phone, false, "asignacion_admin");
        }

        // Autopedido público (incluso si quien prueba en el navegador tiene sesión iniciada):
        // aplica aislamiento geográfico estricto por zona_id o enlace propio ?asesora=.
        return await ZoneOrderAssignmentHelper.PickRotatingConsultantByZoneAsync(
            _db,
            dto.CoverageZoneId,
            dto.CoverageZone,
            dto.ReferredConsultantId
        );
    }

    [HttpGet]
    [Authorize(Roles = $"{AuthRoles.Director},{AuthRoles.Developer},{AuthRoles.Assistant},{AuthRoles.Leader},{AuthRoles.Consultant}")]
    public async Task<IActionResult> GetAll([FromQuery] OrderFilterDto filter)
    {
        var q = _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .AsSplitQuery()
            .AsQueryable();

        // Una consultora solo ve su propia cartera; un líder ve su equipo.
        // El filtro del cliente no puede ampliar el alcance (BOLA / IDOR).
        if (IsAdmin)
        {
            if (!string.IsNullOrWhiteSpace(filter.ConsultantId))
                q = q.Where(o => o.ConsultantId == filter.ConsultantId);
        }
        else if (IsLeader)
        {
            var teamIds = await GetTeamIdsAsync();
            teamIds.Add(CurrentUserId);
            q = q.Where(o => teamIds.Contains(o.ConsultantId));
        }
        else
        {
            q = q.Where(o => o.ConsultantId == CurrentUserId);
        }
        if (!string.IsNullOrWhiteSpace(filter.PaymentStatus))
            q = q.Where(o => o.PaymentStatus == filter.PaymentStatus);
        if (!string.IsNullOrWhiteSpace(filter.DeliveryStatus))
            q = q.Where(o => o.DeliveryStatus == filter.DeliveryStatus);
        if (!string.IsNullOrWhiteSpace(filter.Query))
            q = q.Where(o => o.InvoiceNumber.Contains(filter.Query) || o.ClientName.Contains(filter.Query));

        var pageSize = Math.Clamp(filter.PageSize, 1, 100);
        var page = Math.Max(1, filter.Page);
        var total = await q.CountAsync();
        var orders = await q.OrderByDescending(o => o.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync();

        var consultantIds = orders.Select(o => o.ConsultantId).Distinct().ToList();
        var phoneByConsultant = await _db.Users.AsNoTracking()
            .Where(u => consultantIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => u.Phone);

        return Ok(new
        {
            total,
            page,
            pageSize,
            data = orders.Select(o => MapToDto(o, phoneByConsultant.GetValueOrDefault(o.ConsultantId))).ToList()
        });
    }

    [HttpGet("{id}")]
    [Authorize(Roles = $"{AuthRoles.Director},{AuthRoles.Developer},{AuthRoles.Assistant},{AuthRoles.Leader},{AuthRoles.Consultant}")]
    public async Task<IActionResult> GetById(string id)
    {
        var order = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .AsSplitQuery()
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order == null) return NotFound(new { message = "Orden no encontrada." });
        if (!await CanAccessOrderAsync(order))
            return NotFound(new { message = "Orden no encontrada." });

        return Ok(MapToDto(order));
    }

    [HttpPost]
    [AllowAnonymous]
    public async Task<IActionResult> Create([FromBody] CreateOrderDto dto)
    {
        if (!string.IsNullOrWhiteSpace(dto.TrapField))
            return BadRequest(new { message = "Detección de seguridad perimetral activada." });

        if (!dto.AcceptedHabeasData)
            return BadRequest(new { message = "Debe aceptar la política de tratamiento de datos (Ley 1581)." });

        if (dto.Items.Count is < 1 or > 50)
            return BadRequest(new { message = "El pedido debe tener entre 1 y 50 líneas." });

        var key = Request.Headers["X-Idempotency-Key"].FirstOrDefault() ?? dto.IdempotencyKey;
        if (!string.IsNullOrWhiteSpace(key))
        {
            var existing = await _db.Orders.AsNoTracking().Include(o => o.Items)
                .FirstOrDefaultAsync(o => o.IdempotencyKey == key);
            if (existing != null) return Ok(MapToDto(existing));
        }

        if (string.Equals(dto.Source, "pedido_catalogo", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { message = "Los pedidos por código libre de cartilla están deshabilitados. Agrega los productos directamente desde el catálogo." });

        var isWebOrder =
            string.Equals(dto.Source, "web_catalogo", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(dto.Source, "tienda_web", StringComparison.OrdinalIgnoreCase);

        var productIds = dto.Items.Select(i => i.ProductId).Distinct().ToList();
        if (productIds.Count != dto.Items.Count)
            return BadRequest(new { message = "Hay productos duplicados en el pedido." });

        foreach (var item in dto.Items)
        {
            if (item.Quantity is < 1 or > 99)
                return BadRequest(new { message = "La cantidad por referencia debe estar entre 1 y 99." });
        }

        var requestedPayments = dto.Payments ?? new List<CreatePaymentDto>();
        if (requestedPayments.Count > 20)
            return BadRequest(new { message = "Un pedido no puede tener más de 20 movimientos de pago." });

        foreach (var payment in requestedPayments)
        {
            if (!AllowedPaymentMethods.Contains(payment.Method))
                return BadRequest(new { message = $"Método de pago no válido: {payment.Method}." });
            if (payment.Amount <= 0)
                return BadRequest(new { message = "Cada pago inicial debe tener un monto mayor a cero." });
        }

        var paidAmount = requestedPayments.Sum(p => p.Amount);
        var source = isWebOrder ? "web_catalogo" : "venta_directa";
        var notes = dto.Notes;

        Order? createdOrder = null;
        string? effectiveWhatsapp = null;
        string? assignmentReason = null;
        IActionResult? validationError = null;

        // Serializa stock, correlativo de factura y creación de pagos/notificaciones
        // dentro de una transacción SQL atómica todo-o-nada.
        await InvoiceLock.WaitAsync(HttpContext.RequestAborted);
        try
        {
            var strategy = _db.Database.CreateExecutionStrategy();
            await strategy.ExecuteAsync(async () =>
            {
                await using var tx = await _db.Database.BeginTransactionAsync(HttpContext.RequestAborted);

                if (!string.IsNullOrWhiteSpace(key))
                {
                    var dup = await _db.Orders.AsNoTracking().Include(o => o.Items)
                        .FirstOrDefaultAsync(o => o.IdempotencyKey == key, HttpContext.RequestAborted);
                    if (dup != null)
                    {
                        createdOrder = dup;
                        return;
                    }
                }

                // Anti-tampering: precios, stock y nombres salen siempre del catálogo en BD.
                var products = await _db.Products
                    .Where(p => productIds.Contains(p.Id) && p.IsActive)
                    .ToDictionaryAsync(p => p.Id, HttpContext.RequestAborted);

                var orderItems = new List<OrderItem>();
                foreach (var item in dto.Items)
                {
                    if (!products.TryGetValue(item.ProductId, out var product))
                    {
                        validationError = BadRequest(new { message = $"Producto no disponible: {item.ProductSku}." });
                        return;
                    }
                    if (product.Price <= 0)
                    {
                        validationError = BadRequest(new { message = $"El producto {product.Name} no tiene un precio válido configurado." });
                        return;
                    }
                    if (product.Stock.HasValue)
                    {
                        if (product.Stock.Value <= 0)
                        {
                            validationError = BadRequest(new { message = $"Producto agotado temporalmente: {product.Name}." });
                            return;
                        }
                        if (product.Stock.Value < item.Quantity)
                        {
                            validationError = BadRequest(new { message = $"Solo quedan {product.Stock.Value} unidad(es) disponibles de {product.Name}." });
                            return;
                        }
                        product.Stock = Math.Max(0, product.Stock.Value - item.Quantity);
                        if (product.Stock.Value <= product.MinStockAlert)
                        {
                            await _db.Notifications.AddAsync(new SystemNotification
                            {
                                Id = SystemNotification.CreateId("notif-stk"),
                                TargetRole = AuthRoles.Director,
                                Type = product.Stock.Value <= 0 ? "producto_agotado" : "stock_bajo",
                                Title = SystemNotification.Truncate(product.Stock.Value <= 0 ? $"Producto agotado: {product.Code}" : $"Stock bajo: {product.Code}", 150),
                                Message = SystemNotification.Truncate($"{product.Name} quedó con {product.Stock.Value} unidad(es) tras el pedido.", 500),
                                ReferenceId = product.Id,
                                TargetRoute = "/admin/catalogo",
                                CreatedAt = DateTime.UtcNow
                            }, HttpContext.RequestAborted);
                        }
                    }

                    orderItems.Add(new OrderItem
                    {
                        ProductId = product.Id,
                        ProductSku = product.Code,
                        ProductName = product.Name,
                        UnitPrice = product.Price,
                        Quantity = item.Quantity,
                        Subtotal = Math.Round(product.Price * item.Quantity, 2)
                    });
                }

                var assignment = await ResolveConsultantAsync(dto, isWebOrder);
                var consultant = assignment.AssignedUser;
                if (consultant == null)
                {
                    validationError = BadRequest(new { message = "No hay una asesora o coordinación activa disponible para recibir el pedido." });
                    return;
                }

                var totalAmount = orderItems.Sum(i => i.Subtotal);
                if (paidAmount > totalAmount + 0.01m)
                {
                    validationError = BadRequest(new { message = "La suma de los pagos supera el total del pedido." });
                    return;
                }

                var resolvedZoneLabel = assignment.MatchedZone?.Name
                    ?? (string.IsNullOrWhiteSpace(dto.CoverageZone) ? dto.ClientCity.Trim() : dto.CoverageZone.Trim());

                var order = new Order
                {
                    ClientId = dto.ClientId,
                    ClientName = dto.ClientName.Trim(),
                    ClientPhone = dto.ClientPhone.Trim(),
                    ClientCity = assignment.MatchedZone?.City ?? dto.ClientCity.Trim(),
                    ClientAddress = dto.ClientAddress?.Trim() ?? string.Empty,
                    ClientEmail = dto.ClientEmail?.Trim() ?? string.Empty,
                    ClientDocumentId = dto.ClientDocumentId?.Trim() ?? string.Empty,
                    ClientNeighborhood = dto.ClientNeighborhood?.Trim() ?? string.Empty,
                    ClientPostalCode = dto.ClientPostalCode?.Trim() ?? string.Empty,
                    ConsultantId = consultant.Id,
                    ConsultantName = consultant.FullName,
                    Source = source,
                    Notes = notes,
                    PromoAcknowledgmentsJson = string.IsNullOrWhiteSpace(dto.PromoAcknowledgmentsJson) ? "[]" : dto.PromoAcknowledgmentsJson,
                    CoverageZone = resolvedZoneLabel,
                    CoverageZoneId = assignment.MatchedZone?.Id ?? dto.CoverageZoneId,
                    IdempotencyKey = key,
                    AcceptedHabeasData = true,
                    Items = orderItems,
                    TotalAmount = totalAmount,
                    InvoiceNumber = await NextInvoiceNumberAsync(),
                };

                order.Payments = requestedPayments.Select(p => new OrderPayment
                {
                    Id = Guid.NewGuid().ToString(),
                    OrderId = order.Id,
                    Amount = p.Amount,
                    Method = p.Method.ToLowerInvariant(),
                    Note = p.Note,
                    RegisteredBy = string.IsNullOrWhiteSpace(CurrentUserId) ? null : CurrentUserId,
                    Date = p.Date ?? DateTime.UtcNow,
                }).ToList();
                order.PaymentStatus = DerivePaymentStatus(order.TotalAmount, paidAmount);

                _db.Orders.Add(order);
                if (isWebOrder)
                {
                    await ZoneOrderAssignmentHelper.CreateWebOrderNotificationsAsync(
                        _db,
                        order,
                        consultant,
                        order.CoverageZone,
                        assignment.EscalatedToCoordination
                    );
                }

                await _db.SaveChangesAsync(HttpContext.RequestAborted);
                await tx.CommitAsync(HttpContext.RequestAborted);

                createdOrder = order;
                effectiveWhatsapp = assignment.EffectiveWhatsapp ?? consultant.Phone;
                assignmentReason = assignment.AssignmentReason;
            });
        }
        finally
        {
            InvoiceLock.Release();
        }

        if (validationError != null) return validationError;
        if (createdOrder == null) return StatusCode(500, new { message = "No se pudo confirmar la creación del pedido." });

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        if (!string.IsNullOrWhiteSpace(createdOrder.PromoAcknowledgmentsJson) && createdOrder.PromoAcknowledgmentsJson != "[]")
        {
            var promoActor = string.IsNullOrWhiteSpace(CurrentUserId) ? createdOrder.ClientPhone : CurrentUserId;
            await _audit.LogAsync(promoActor, "CONSTANCIA_PROMO_ORDEN", "pedidos", createdOrder.Id,
                new { createdOrder.InvoiceNumber, createdOrder.Source, acknowledgments = createdOrder.PromoAcknowledgmentsJson }, ip);
        }

        await _audit.LogAsync(
            string.IsNullOrWhiteSpace(CurrentUserId) ? createdOrder.ClientEmail : CurrentUserId,
            "CREAR_PEDIDO",
            "pedidos",
            createdOrder.Id,
            new { createdOrder.InvoiceNumber, createdOrder.TotalAmount, createdOrder.ClientName, createdOrder.Source, createdOrder.CoverageZone, assignmentReason },
            ip);

        return CreatedAtAction(nameof(GetById), new { id = createdOrder.Id }, MapToDto(createdOrder, effectiveWhatsapp));
    }

    [HttpPatch("{id}/status")]
    [Authorize(Roles = $"{AuthRoles.Director},{AuthRoles.Developer},{AuthRoles.Assistant},{AuthRoles.Leader},{AuthRoles.Consultant}")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateOrderStatusDto dto)
    {
        var order = await _db.Orders
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.Id == id);
        if (order == null) return NotFound(new { message = "Orden no encontrada." });
        if (!await CanAccessOrderAsync(order))
            return NotFound(new { message = "Orden no encontrada." });

        if (!string.IsNullOrWhiteSpace(dto.PaymentStatus) &&
            !AllowedPaymentStatuses.Contains(dto.PaymentStatus))
            return BadRequest(new { message = "Estado de pago no válido." });

        if (!string.IsNullOrWhiteSpace(dto.DeliveryStatus))
        {
            if (!AllowedDeliveryStatuses.Contains(dto.DeliveryStatus))
                return BadRequest(new { message = "Estado de entrega no válido." });
            order.DeliveryStatus = dto.DeliveryStatus.ToLowerInvariant();
        }

        var paid = order.Payments.Sum(p => p.Amount);
        var derived = order.DeliveryStatus == "cancelado"
            ? "anulada"
            : DerivePaymentStatus(order.TotalAmount, paid);

        if (!string.IsNullOrWhiteSpace(dto.PaymentStatus) &&
            !string.Equals(dto.PaymentStatus, derived, StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                message = "El estado de pago se calcula desde los pagos y la anulación. Use el endpoint de pagos."
            });
        }

        // Anular congela la factura; al reactivar la entrega se recalcula el
        // estado real según el dinero que sigue registrado.
        order.PaymentStatus = derived;

        if (dto.Notes != null) order.Notes = dto.Notes;
        order.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        var ipStatus = HttpContext.Connection.RemoteIpAddress?.ToString();
        await _audit.LogAsync(CurrentUserId, "CAMBIO_ESTADO_PEDIDO", "pedidos", order.Id, new { order.InvoiceNumber, deliveryStatus = order.DeliveryStatus, paymentStatus = order.PaymentStatus }, ipStatus);
        return Ok(new { success = true, order.Id, order.PaymentStatus, order.DeliveryStatus });
    }

    /// <summary>
    /// Reemplaza el historial de pagos de un pedido. El frontend envía la
    /// lista completa al registrar, editar o eliminar un abono.
    /// </summary>
    [HttpPut("{id}/payments")]
    [Authorize(Roles = $"{AuthRoles.Director},{AuthRoles.Developer},{AuthRoles.Assistant},{AuthRoles.Leader},{AuthRoles.Consultant}")]
    public async Task<IActionResult> UpdatePayments(string id, [FromBody] List<CreatePaymentDto> payments)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .AsSplitQuery()
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order == null) return NotFound(new { message = "Orden no encontrada." });
        if (!await CanAccessOrderAsync(order))
            return NotFound(new { message = "Orden no encontrada." });

        if (payments.Count > 20)
            return BadRequest(new { message = "Un pedido no puede tener más de 20 movimientos de pago." });

        foreach (var payment in payments)
        {
            var isRefund = string.Equals(payment.Method, "reembolso", StringComparison.OrdinalIgnoreCase);

            if (isRefund && payment.Amount >= 0)
                return BadRequest(new { message = "Un reembolso debe registrarse con monto negativo." });
            if (!isRefund && payment.Amount <= 0)
                return BadRequest(new { message = "Cada pago o abono debe tener un monto mayor a cero." });

            if (!AllowedPaymentMethods.Contains(payment.Method))
                return BadRequest(new { message = $"Método de pago no válido: {payment.Method}." });
        }

        var paidAmount = payments.Sum(p => p.Amount);
        if (paidAmount > order.TotalAmount + 0.01m)
            return BadRequest(new { message = "La suma de los pagos supera el total del pedido." });
        if (paidAmount < 0)
            return BadRequest(new { message = "Los reembolsos superan el dinero recibido en el pedido." });

        var strategy = _db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(HttpContext.RequestAborted);
            _db.OrderPayments.RemoveRange(order.Payments);
            order.Payments = payments.Select(p => new OrderPayment
            {
                Id = Guid.NewGuid().ToString(),
                OrderId = order.Id,
                Amount = p.Amount,
                Method = p.Method.ToLowerInvariant(),
                Note = p.Note,
                RegisteredBy = string.IsNullOrWhiteSpace(CurrentUserId) ? null : CurrentUserId,
                Date = p.Date ?? DateTime.UtcNow,
            }).ToList();
            order.PaymentStatus = order.DeliveryStatus == "cancelado"
                ? "anulada"
                : DerivePaymentStatus(order.TotalAmount, paidAmount);
            order.UpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync(HttpContext.RequestAborted);
            await tx.CommitAsync(HttpContext.RequestAborted);
        });

        await _audit.LogAsync(
            CurrentUserId,
            "ACTUALIZAR_PAGOS_PEDIDO",
            "pedidos",
            order.Id,
            new { order.InvoiceNumber, paidAmount, order.PaymentStatus, paymentsCount = order.Payments.Count },
            HttpContext.Connection.RemoteIpAddress?.ToString());

        return Ok(MapToDto(order));
    }

    [HttpPatch("{id}/assign")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> AssignConsultant(string id, [FromBody] AssignConsultantDto dto)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == id);
        if (order == null) return NotFound(new { message = "Orden no encontrada." });

        var target = await _db.Users.AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == dto.ConsultantId && u.IsActive &&
                (u.Role == UserRole.Consultant || u.Role == UserRole.Leader || u.Role == UserRole.Director));
        if (target == null)
            return BadRequest(new { message = "La asesora seleccionada no existe o está inactiva." });

        if (!ZoneOrderAssignmentHelper.HasValidWhatsapp(target.Phone))
            return BadRequest(new { message = "La asesora seleccionada no tiene un número de WhatsApp válido (mínimo 10 dígitos)." });

        var previousConsultant = order.ConsultantName;
        order.ConsultantId = target.Id;
        order.ConsultantName = target.FullName;
        order.UpdatedAt = DateTime.UtcNow;

        await _db.Notifications.AddAsync(new SystemNotification
        {
            Id = SystemNotification.CreateId("notif-reasg"),
            UserId = target.Id,
            Type = "pedido_reasignado",
            Title = "Te reasignaron un pedido para atención",
            Message = SystemNotification.Truncate($"Coordinación te asignó el pedido {order.InvoiceNumber} de {order.ClientName} ({order.CoverageZone}) por ${order.TotalAmount:N0} COP.", 500),
            ReferenceId = order.Id,
            TargetRoute = "/consultora/ventas",
            CreatedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync();
        await _audit.LogAsync(CurrentUserId, "REASIGNAR_PEDIDO", "pedidos", order.Id,
            new { order.InvoiceNumber, from = previousConsultant, to = target.FullName, target.Phone },
            HttpContext.Connection.RemoteIpAddress?.ToString());

        return Ok(new { success = true, order.Id, order.ConsultantId, order.ConsultantName, consultantPhone = target.Phone });
    }

    private async Task<string> NextInvoiceNumberAsync()
    {
        var prefix = $"FAC-{DateTime.UtcNow:yyyyMM}-";
        var latest = await _db.Orders.AsNoTracking()
            .Where(o => o.InvoiceNumber.StartsWith(prefix))
            .OrderByDescending(o => o.InvoiceNumber)
            .Select(o => o.InvoiceNumber)
            .FirstOrDefaultAsync();

        var nextSeq = latest != null && latest.Length > prefix.Length &&
                      int.TryParse(latest.AsSpan(prefix.Length), out var seq)
            ? seq + 1
            : 1;

        return $"{prefix}{nextSeq:D4}";
    }

    private static string DerivePaymentStatus(decimal total, decimal paid)
    {
        if (paid <= 0) return "pendiente";
        if (paid + 0.01m >= total) return "pagado";
        return "abono";
    }

    private static OrderDto MapToDto(Order o) => MapToDto(o, null);

    private static OrderDto MapToDto(Order o, string? consultantPhone) => new(
        o.Id, o.InvoiceNumber, o.ClientId, o.ClientName, o.ClientPhone, o.ClientCity, o.ClientAddress,
        o.ClientEmail, o.ClientDocumentId, o.ClientNeighborhood, o.ClientPostalCode,
        o.ConsultantId, o.ConsultantName, o.TotalAmount, o.PaymentStatus, o.DeliveryStatus,
        o.Source, o.Notes, o.CreatedAt, o.UpdatedAt,
        o.Items.Select(i => new OrderItemDto(
            i.Id, i.OrderId, i.ProductId, i.ProductSku, i.ProductName, i.UnitPrice, i.Quantity, i.Subtotal
        )).ToList(),
        o.Payments
            .OrderBy(p => p.Date)
            .Select(p => new PaymentDto(p.Id, p.Amount, p.Method, p.Note, p.Date))
            .ToList(),
        o.IdempotencyKey, o.AcceptedHabeasData, o.CoverageZone, o.PromoAcknowledgmentsJson, consultantPhone, o.CoverageZoneId
    );
}
