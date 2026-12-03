export interface DepartmentDirectoryEntry {
  department: string;
  municipalities: string[];
}

/**
 * Directorio curado de departamentos y municipios de Colombia (priorizando Huila y regiones vecinas)
 * para que la administradora habilite nuevos municipios sin errores tipográficos a medida que crezca la red.
 */
export const COLOMBIA_DIRECTORY: DepartmentDirectoryEntry[] = [
  {
    department: 'Huila',
    municipalities: [
      'Neiva',
      'Rivera',
      'Palermo',
      'Campoalegre',
      'Aipe',
      'Tello',
      'Baraya',
      'Villavieja',
      'Yaguará',
      'Hobo',
      'Algeciras',
      'Gigante',
      'Garzón',
      'Pitalito',
      'La Plata',
      'San Agustín',
      'Timaná',
      'Isnos',
    ],
  },
  {
    department: 'Tolima',
    municipalities: ['Ibagué', 'Espinal', 'Melgar', 'Chaparral', 'Natagaima', 'Saldaña', 'Honda'],
  },
  {
    department: 'Caquetá',
    municipalities: ['Florencia', 'San Vicente del Caguán', 'El Doncello', 'Puerto Rico', 'Belén de los Andaquíes'],
  },
  {
    department: 'Cundinamarca',
    municipalities: ['Bogotá D.C.', 'Soacha', 'Chía', 'Zipaquirá', 'Girardot', 'Fusagasugá', 'Mosquera', 'Madrid'],
  },
  {
    department: 'Valle del Cauca',
    municipalities: ['Cali', 'Palmira', 'Jamundí', 'Yumbo', 'Tuluá', 'Buga', 'Buenaventura'],
  },
  {
    department: 'Antioquia',
    municipalities: ['Medellín', 'Envigado', 'Itagüí', 'Bello', 'Sabaneta', 'Rionegro'],
  },
  {
    department: 'Cauca',
    municipalities: ['Popayán', 'Santander de Quilichao', 'Inzá', 'Páez'],
  },
  {
    department: 'Meta',
    municipalities: ['Villavicencio', 'Acacías', 'Granada'],
  },
];
