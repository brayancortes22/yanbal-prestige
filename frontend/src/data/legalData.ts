import type { LegalDocs } from '../types';

export const legalDefaults: LegalDocs = {
  terminos: {
    tag: 'Condiciones de uso y compra',
    title: 'Términos y Condiciones',
    intro:
      'Estos términos regulan el uso del sitio y la compra de productos a través de la tienda independiente ZORVELA. Al navegar o comprar aceptas estas condiciones.',
    sections: [
      {
        heading: '1. Quién administra el sitio',
        body: [
          'Este sitio es administrado por la tienda independiente ZORVELA, dedicada a la comercialización y asesoría de productos Yanbal en Colombia. No es el sitio corporativo oficial de Yanbal International ni de Yanbal de Colombia S.A.S.',
          'Canal de atención: contacto@zorvela.com y el WhatsApp publicado en el pie de página.',
        ],
      },
      {
        heading: '2. Productos y precios',
        body: [
          'Los precios se expresan en pesos colombianos (COP), incluyen IVA cuando aplica y pueden cambiar sin previo aviso según la campaña vigente.',
          'Las fotografías son ilustrativas. El color, empaque o presentación pueden variar ligeramente por parte del fabricante.',
          'La disponibilidad está sujeta al inventario de la campaña. Si un producto no está disponible, te contactaremos para ofrecer un reemplazo o el reembolso.',
        ],
      },
      {
        heading: '3. Pedidos, pagos y alcance fiscal',
        body: [
          'El pedido queda registrado con un comprobante interno y asignado a una consultora. La confirmación final se realiza por WhatsApp.',
          'Aceptamos efectivo, transferencia, Nequi, Daviplata y tarjeta, según lo acordado con tu consultora. No almacenamos datos completos de tarjetas.',
          'Los abonos y saldos se registran en el comprobante. El estado “pagado” solo se marca cuando el dinero fue recibido.',
          'Los comprobantes y PDF generados en esta plataforma son documentos internos de control y seguimiento; NO constituyen Factura Electrónica de Venta ante la DIAN ni son válidos como soporte para declaración de renta o deducciones tributarias.',
        ],
      },
      {
        heading: '4. Envíos y entregas',
        body: [
          'Los tiempos de entrega dependen de la ciudad y de la transportadora. Te informaremos el costo y la fecha estimada antes de despachar.',
          'Es responsabilidad de la clienta suministrar una dirección y un teléfono correctos. Si el pedido se devuelve por datos erróneos, el nuevo envío puede generar un costo adicional.',
        ],
      },
      {
        heading: '5. Garantía y propiedad intelectual',
        body: [
          'Los productos cuentan con la garantía legal y la garantía de fábrica Yanbal. Las reclamaciones por defecto se gestionan según la Ley 1480 de 2011.',
          'Las marcas, logotipos e imágenes de producto son propiedad de Yanbal International y se usan con autorización de la red independiente.',
        ],
      },
      {
        heading: '6. Ley aplicable',
        body: [
          'Estos términos se rigen por las leyes de la República de Colombia. Cualquier controversia se atenderá primero por el canal de atención y luego ante la Superintendencia de Industria y Comercio (SIC).',
        ],
      },
    ],
  },
  privacidad: {
    tag: 'Protección de datos personales',
    title: 'Política de Privacidad y Habeas Data',
    intro:
      'Tratamos tus datos personales conforme a la Ley 1581 de 2012, el Decreto 1377 de 2013 y las instrucciones de la Superintendencia de Industria y Comercio.',
    sections: [
      {
        heading: '1. Responsable del tratamiento',
        body: [
          'Zorvela (red de Consultoras y Directoras Independientes) es el responsable del tratamiento de los datos recolectados en este sitio.',
          'Canal para ejercer tus derechos: contacto@zorvela.com.',
        ],
      },
      {
        heading: '2. Datos que recolectamos',
        body: [
          'Datos de identificación y contacto: nombre, cédula o NIT, teléfono/WhatsApp, correo electrónico, ciudad, barrio, dirección y código postal.',
          'Datos comerciales: productos comprados, valores, abonos, saldos, historial de pedidos y preferencias de belleza que decidas compartir.',
          'Datos técnicos: dirección IP, tipo de navegador y eventos de seguridad necesarios para prevenir fraude y ataques.',
        ],
      },
      {
        heading: '3. Finalidades',
        body: [
          'Gestionar pedidos, facturación, envíos, garantías, devoluciones y cobros.',
          'Enviar la factura, novedades de campaña y recomendaciones de productos cuando hayas autorizado el contacto.',
          'Cumplir obligaciones legales, contables y tributarias, y mantener la seguridad del sitio.',
        ],
      },
      {
        heading: '4. Tus derechos',
        body: [
          'Puedes conocer, actualizar, rectificar y suprimir tus datos, solicitar prueba de la autorización, revocar el consentimiento y presentar quejas ante la SIC.',
          'Para ejercerlos escríbenos a contacto@yanbalprestige.com indicando tu nombre, documento y la solicitud concreta. Responderemos en los términos legales (máximo 15 días hábiles para consultas y 15 para reclamos).',
        ],
      },
      {
        heading: '5. Conservación y seguridad',
        body: [
          'Conservamos los datos mientras exista la relación comercial y durante los plazos contables y tributarios aplicables.',
          'Aplicamos controles de acceso, cifrado de credenciales, registro de auditoría y copias de seguridad. Ningún sistema es 100 % infalible, pero trabajamos para reducir el riesgo.',
        ],
      },
      {
        heading: '6. Encargados y transferencias',
        body: [
          'Podemos usar proveedores de hosting, base de datos, mensajería y transporte que tratan datos por cuenta nuestra y con obligaciones de confidencialidad.',
          'No vendemos ni alquilamos tus datos a terceros.',
        ],
      },
    ],
  },
  cookies: {
    tag: 'Navegación y consentimiento',
    title: 'Política de Cookies',
    intro:
      'Usamos cookies y almacenamiento local para que el sitio funcione, recuerde tu sesión y cargue más rápido. Aquí te explicamos cuáles usamos.',
    sections: [
      {
        heading: '1. Cookies necesarias',
        body: [
          'Mantienen la sesión iniciada, protegen el formulario y permiten recordar el carrito. Sin ellas el sitio no puede funcionar correctamente.',
        ],
      },
      {
        heading: '2. Almacenamiento de preferencias',
        body: [
          'Guardamos en tu navegador una copia de los datos del catálogo, clientas y pedidos para mostrarlos al instante y revalidarlos en segundo plano. Esta copia no se comparte con terceros.',
        ],
      },
      {
        heading: '3. Analítica y terceros',
        body: [
          'Si se activan herramientas de analítica o mapas incrustados, estos proveedores pueden instalar sus propias cookies. Solo se cargan cuando la función está habilitada.',
        ],
      },
      {
        heading: '4. Cómo controlarlas',
        body: [
          'Puedes borrar o bloquear cookies desde la configuración de tu navegador. Si bloqueas las necesarias, algunas funciones como el inicio de sesión o el carrito dejarán de funcionar.',
        ],
      },
    ],
  },
  devoluciones: {
    tag: 'Cambios, retracto y reembolsos',
    title: 'Política de Devoluciones y Reembolsos',
    intro:
      'Queremos que compres con confianza. Esta política sigue la Ley 1480 de 2011 (Estatuto del Consumidor) y las condiciones comerciales de Zorvela.',
    sections: [
      {
        heading: '1. Derecho de retracto',
        body: [
          'En compras a distancia puedes ejercer el derecho de retracto dentro de los cinco (5) días hábiles siguientes a la entrega, siempre que el producto esté sin uso, cerrado y en su empaque original.',
          'El costo del transporte de devolución corre por cuenta de la clienta, salvo que el producto haya llegado defectuoso o equivocado.',
        ],
      },
      {
        heading: '2. Producto defectuoso o incorrecto',
        body: [
          'Si el producto llegó averiado, vencido o no corresponde al pedido, escríbenos dentro de los cinco (5) días hábiles con fotos y el número de factura. Asumimos el envío y gestionamos el cambio o el reembolso.',
        ],
      },
      {
        heading: '3. Excepciones',
        body: [
          'Por razones de higiene y salud, no se aceptan devoluciones de productos abiertos o usados de cuidado personal, maquillaje aplicado o ropa interior, salvo defecto de fábrica.',
          'Los productos personalizados o en promoción final pueden tener condiciones especiales, que se informarán antes de la compra.',
        ],
      },
      {
        heading: '4. Cómo solicitar una devolución',
        body: [
          'Escríbenos a contacto@yanbalprestige.com o por WhatsApp con: número de factura, nombre, producto y motivo. Te confirmaremos si aplica y la dirección de recolección.',
          'Una vez recibido y verificado el producto, procesaremos el reembolso por el mismo medio de pago en un plazo máximo de treinta (30) días calendario.',
        ],
      },
      {
        heading: '5. Registro contable',
        body: [
          'Toda devolución queda registrada en la factura como movimiento de reembolso. La factura se marca como anulada cuando la cancelación es total, para mantener la contabilidad trazable.',
        ],
      },
    ],
  },
};
