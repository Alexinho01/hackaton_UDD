// `variantes` imitan lo que entrega Web Speech API en es-CL: sin puntuación, minúsculas, números en dígitos o palabras.
export const casosPrueba = [
  {
    pacienteId: 'luis-carrasco',
    transcripcion:
      'Paciente don Luis Carrasco, 78 años, viene por mareo desde ayer en la tarde, dice que se le mueve todo al pararse. Toma enalapril y metformina. Presión 178 104, pulso 88, saturación 96, hemoglucotest 165. No tiene dolor de pecho.',
    variantes: [
      'don luis carrasco 78 años viene por mareo desde ayer presión 178 sobre 104 pulso 88 por minuto satura 96 hemoglucotest 165 no tiene dolor de pecho',
      'paciente con mareo al pararse presión 178 con 104 saturando 96% hgt 165 pulso 88',
      'mareo desde ayer presión ciento setenta y ocho sobre ciento cuatro pulso ochenta y ocho saturación noventa y seis hemoglucotest ciento sesenta y cinco',
    ],
    esperado: { signos: { paSistolica: 178, paDiastolica: 104, fc: 88, satO2: 96, glicemia: 165 }, derivar: true, prioridad: 'alta' },
  },
  {
    pacienteId: 'rosa-munoz',
    transcripcion:
      'Doña Rosa Muñoz, 54 años, viene a control de diabetes. Se siente bien, sin molestias. Presión 124 con 78, pulso 72, saturación 98, glicemia 142. Sigue con la metformina y la atorvastatina.',
    variantes: [
      'control de diabetes se siente bien presión 124 sobre 78 pulso 72 por minuto satura 98 hgt 142',
      'doña rosa control de diabetes sin molestias presión 124 con 78 saturando 98% hemoglucotest 142 pulso 72',
      'control de diabetes presión ciento veinticuatro con setenta y ocho pulso setenta y dos saturación noventa y ocho glicemia ciento cuarenta y dos',
    ],
    esperado: { signos: { paSistolica: 124, paDiastolica: 78, fc: 72, satO2: 98, glicemia: 142 }, derivar: false, prioridad: 'baja' },
  },
  {
    pacienteId: 'tomas-pena',
    transcripcion:
      'Tomás Peña, 6 años, viene con la mamá. Tiene fiebre hace 3 días, temperatura 39,2, está decaído y casi no quiere comer. Pulso 112, saturación 97. La mamá le dio paracetamol en la casa.',
    variantes: [
      'fiebre hace 3 días decaído temperatura 39 coma 2 pulso 112 por minuto satura 97',
      'tomás 6 años fiebre hace tres días 39 2 de temperatura pulso 112 saturando 97%',
      'fiebre hace 3 días decaído temperatura treinta y nueve coma dos pulso ciento doce saturación noventa y siete',
    ],
    esperado: { signos: { temperatura: 39.2, fc: 112, satO2: 97 }, derivar: true, prioridad: 'media' },
  },
]
