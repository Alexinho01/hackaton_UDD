export type Prioridad = 'alta' | 'media' | 'baja';

export interface Paciente {
  id: string; rut: string; nombre: string; edad: number; sexo: 'F' | 'M';
  localidad: string; telefono: string;
  contactoFamiliar: { nombre: string; relacion: string; telefono: string };
  antecedentes: string[]; medicamentos: string[]; alergias: string[];
}

export interface SignosVitales {
  paSistolica?: number; paDiastolica?: number; fc?: number; fr?: number;
  temperatura?: number; satO2?: number; glicemia?: number;
}

export interface Alerta {
  senal: string;          // "Presión muy alta"
  razon: string;          // "170/100 con mareo en mayor de 75 años"
  severidad: 'roja' | 'amarilla';
  fuente: 'regla' | 'ia';
}

export interface Ficha {
  pacienteId: string;
  transcripcion: string;
  motivoConsulta: string;
  sintomas: string[];
  signos: SignosVitales;
  medicamentosActuales: string[];
  alertas: Alerta[];
  sugerencia: { derivar: boolean; prioridad: Prioridad; especialidad: string; justificacion: string };
  paciente?: Paciente; // copia al momento de la atención: los inscritos en la posta no están en data/
  indicacionesPaciente: string; // mensaje final al paciente (o a su adulto responsable si es menor de 15)
}

export interface PasoDerivacion {
  id: string;
  tipo: 'hospital' | 'hora' | 'traslado' | 'familia' | 'medico' | 'mensaje';
  estado: 'en_curso' | 'ok' | 'reintento' | 'error';
  titulo: string;         // "Hora confirmada en Hospital de Curacaví"
  detalle?: string;
}

export interface Derivacion {
  id: string;
  ficha: Ficha;
  hospital: string;
  hora: string;           // ISO
  traslado: { tipo: string; salida: string };
  pasos: PasoDerivacion[];
  mensajePaciente: { texto: string; aprobado: boolean };
}

export interface Atencion { id: string; pacienteId: string; ficha: Ficha; derivacion?: Derivacion; creadaEn: string }
