// Chat de ejemplo realista en formato WhatsApp para probar ChatWrapped al instante
export const DEMO_CHAT_FILENAME = 'Chat de WhatsApp con Sofía 💕.txt';

export function generateDemoChatText(): string {
  const lines: string[] = [
    '14/02/2025, 9:15 a. m. - Los mensajes y las llamadas están cifrados de extremo a extremo. Nadie fuera de este chat, ni siquiera WhatsApp, puede leerlos ni escucharlos.',
  ];

  const sampleDialogues: Array<{
    dayOffset: number;
    hour: number;
    minute: number;
    messages: Array<{ sender: 'Sofía' | 'Alejandro'; delayMin: number; text: string }>;
  }> = [
    {
      dayOffset: 0,
      hour: 21,
      minute: 12,
      messages: [
        { sender: 'Sofía', delayMin: 0, text: 'Holaa!! Al fin pude escribirte 😂✨' },
        { sender: 'Alejandro', delayMin: 3, text: 'Hola Sofía! Jajaja pensé que te habías olvidado de mí 👀' },
        { sender: 'Sofía', delayMin: 2, text: 'Jamás!! Es que salí tardísimo de la uni hoy 😭' },
        { sender: 'Alejandro', delayMin: 4, text: 'Te entiendo full, este semestre está brutal 💀' },
        { sender: 'Sofía', delayMin: 1, text: 'Literal necesito café urgente mañana ☕️😂' },
        { sender: 'Alejandro', delayMin: 2, text: 'Vamos por café después de clase pues! Yo invito 🔥' },
        { sender: 'Sofía', delayMin: 1, text: 'Ayyy obvio sí!! Me encanta el plan ❤️🥹' },
      ],
    },
    {
      dayOffset: 1,
      hour: 1,
      minute: 18,
      messages: [
        { sender: 'Sofía', delayMin: 0, text: 'Oye estás despierto todavía? 👀🌙' },
        { sender: 'Alejandro', delayMin: 6, text: 'Siempre despierto a esta hora jaja qué pasó? 😂' },
        { sender: 'Sofía', delayMin: 1, text: 'Tengo un chisme buenísimo que no puedo esperar a mañana 😭🔥' },
        { sender: 'Alejandro', delayMin: 2, text: 'Cuenta ya!! Amo el chisme nocturno 💀😂' },
        { sender: 'Sofía', delayMin: 2, text: 'Resulta que Camila se encontró con su ex en el concierto!! 😱' },
        { sender: 'Alejandro', delayMin: 3, text: 'NO PUEDE SER jajaja dime todooo 😂🔥' },
        { sender: 'Sofía', delayMin: 2, text: 'Te juro que casi me muero de la risa cuando me contó 😭❤️' },
        { sender: 'Alejandro', delayMin: 5, text: 'Mañana en el café me das la versión extendida ☕️✨' },
        { sender: 'Sofía', delayMin: 1, text: 'Obvio sí!! Buenas noches corazón ❤️🌙' },
        { sender: 'Alejandro', delayMin: 2, text: 'Buenas noches Sofía, descansa mucho ❤️✨' },
      ],
    },
    {
      dayOffset: 3,
      hour: 14,
      minute: 30,
      messages: [
        { sender: 'Alejandro', delayMin: 0, text: 'Sofi ya llegué al café, pedí tu latte favorito ☕️' },
        { sender: 'Sofía', delayMin: 18, text: 'Ay perdón!! Vengo corriendo en el tráfico 😭😭' },
        { sender: 'Alejandro', delayMin: 2, text: 'Tranquila jaja aquí te espero sin apuro ❤️' },
        { sender: 'Sofía', delayMin: 4, text: 'Eres lo máximo de verdad 🥹❤️ ya estoy bajando' },
        { sender: 'Sofía', delayMin: 1, text: '<Multimedia omitido>' },
        { sender: 'Alejandro', delayMin: 1, text: 'Jajaja te veo desde aquí 😂' },
      ],
    },
    {
      dayOffset: 5,
      hour: 23,
      minute: 42,
      messages: [
        { sender: 'Sofía', delayMin: 0, text: 'Mira esta canción que acabo de descubrir, me recordó full a ti 🎧✨' },
        { sender: 'Alejandro', delayMin: 12, text: 'A ver pásala! Seguro está buenísima 🔥' },
        { sender: 'Sofía', delayMin: 2, text: 'La tengo en repeat desde las 10 de la noche 😭❤️' },
        { sender: 'Alejandro', delayMin: 5, text: 'Uf temazo total!! Me encanta tu gusto musical 🫶🔥' },
        { sender: 'Sofía', delayMin: 2, text: 'Obviooo, siempre recomiendo pura joya 😂✨' },
        { sender: 'Alejandro', delayMin: 19, text: 'Oye tenemos que ir a la playa este finde 🌊☀️' },
        { sender: 'Sofía', delayMin: 3, text: 'SIIII por favor necesito playa urgente!! 😍🌊' },
        { sender: 'Alejandro', delayMin: 4, text: 'Listo, sábado temprano salimos. Llevo música y café ☕️🔥' },
        { sender: 'Sofía', delayMin: 1, text: 'El mejor plan del mundo ❤️🥹' },
      ],
    },
    {
      dayOffset: 7,
      hour: 2,
      minute: 14,
      messages: [
        { sender: 'Alejandro', delayMin: 0, text: 'Otra vez despiertos a las 2am jajaja 💀🌙' },
        { sender: 'Sofía', delayMin: 4, text: 'Literal somos unos vampiros 😂🧛‍♀️' },
        { sender: 'Alejandro', delayMin: 3, text: 'El mejor horario para hablar de la vida y chismear 😂❤️' },
        { sender: 'Sofía', delayMin: 2, text: 'Siii te juro que contigo se me pasan las horas volando 🥹✨' },
        { sender: 'Alejandro', delayMin: 2, text: 'A mí igual Sofía, me haces reír demasiado ❤️😂' },
        { sender: 'Sofía', delayMin: 3, text: 'Bueno ahora sí a dormir que mañana madrugamos 😭❤️' },
        { sender: 'Alejandro', delayMin: 1, text: 'Duerme rico! Mañana hablamos ❤️🌙' },
      ],
    },
    {
      dayOffset: 10,
      hour: 19,
      minute: 20,
      messages: [
        { sender: 'Sofía', delayMin: 0, text: 'Oye dónde andas? Te desapareciste toda la tarde 👀😂' },
        { sender: 'Alejandro', delayMin: 47, text: 'Perdóoon!! Estuve en reunión eterna sin señal 💀😭' },
        { sender: 'Sofía', delayMin: 2, text: 'Te salvaste porque te extrañaba jajaja 🥹❤️' },
        { sender: 'Alejandro', delayMin: 1, text: 'Ayyy yo también te extrañé full ❤️ qué cenamos hoy?' },
        { sender: 'Sofía', delayMin: 2, text: 'Sushi o pizza? Dilema serio 😂🍕🍣' },
        { sender: 'Alejandro', delayMin: 2, text: 'Sushi hoy y pizza el domingo, solución perfecta 🔥😂' },
        { sender: 'Sofía', delayMin: 1, text: 'Por eso eres mi persona favorita ❤️✨' },
      ],
    },
    {
      dayOffset: 12,
      hour: 22,
      minute: 5,
      messages: [
        { sender: 'Sofía', delayMin: 0, text: 'Llegué a casa!! La pasé increíble hoy contigo ❤️🥹' },
        { sender: 'Alejandro', delayMin: 5, text: 'Qué bueno amor!! Yo también la pasé brutal, el sushi estaba 10/10 🔥❤️' },
        { sender: 'Sofía', delayMin: 1, text: 'Jajaja y el helado después ni se diga 😂🍦' },
        { sender: 'Alejandro', delayMin: 3, text: 'Literal nos reímos de todo 😂❤️' },
        { sender: 'Sofía', delayMin: 2, text: 'Oye ya viste la serie nueva? Necesito comentarla contigo ya 😭🔥' },
        { sender: 'Alejandro', delayMin: 8, text: 'Me faltan dos capítulos!! No me hagas spoiler por favor 😂💀' },
        { sender: 'Sofía', delayMin: 1, text: 'Míralos hoy para chismear mañana temprano 😂✨' },
      ],
    },
  ];

  // Replicar patrones a lo largo de varios meses para estadísticas ricas y realistas
  const startDate = new Date(2025, 1, 14); // 14 Feb 2025
  const totalCycles = 18;

  const extraSnippets = [
    ['Sofía', 'Buenos días!! Cómo amaneciste hoy? ☀️❤️'],
    ['Alejandro', 'Súper bien y tú? Ya tomaste café? ☕️😂'],
    ['Sofía', 'Obvio sí, sin café no funciono jajaja 😂☕️'],
    ['Alejandro', 'Te paso buscando a las 7 para cenar? 🔥'],
    ['Sofía', 'Siii perfecto!! Te quiero muchísimo ❤️🥹'],
    ['Alejandro', 'Yo te quiero más ❤️✨ nos vemos ahorita'],
    ['Sofía', 'Oye tengo demasiado chisme de hoy 😭😂'],
    ['Alejandro', 'Jajaja nunca decepcionas, cuenta todo 🔥'],
    ['Sofía', 'No vas a creer lo que pasó en la oficina 💀😭'],
    ['Alejandro', 'Ayy nooo jajaja qué locura 😂❤️'],
    ['Sofía', 'Me encanta hablar contigo hasta tarde 🌙✨'],
    ['Alejandro', 'Contigo siempre vale la pena trasnochar ❤️🌙'],
  ] as const;

  for (let cycle = 0; cycle < totalCycles; cycle++) {
    const cycleDayBase = cycle * 16;

    for (const block of sampleDialogues) {
      let current = new Date(startDate.getTime());
      current.setDate(current.getDate() + cycleDayBase + block.dayOffset);
      current.setHours(block.hour, block.minute, 0, 0);

      for (const msg of block.messages) {
        // Variar ligeramente los tiempos entre ciclos
        const jitter = (cycle * 3 + msg.delayMin) % 7;
        const extraDelay =
          msg.sender === 'Alejandro' && msg.delayMin > 0
            ? msg.delayMin + jitter * 2
            : msg.delayMin + Math.floor(jitter / 2);

        current = new Date(current.getTime() + extraDelay * 60000);
        lines.push(formatWhatsAppLine(current, msg.sender, msg.text));
      }
    }

    // Añadir algunos mensajes extra de madrugada y fines de semana
    const bonusDate = new Date(startDate.getTime());
    bonusDate.setDate(bonusDate.getDate() + cycleDayBase + 9);
    bonusDate.setHours(cycle % 3 === 0 ? 0 : 22, 15 + (cycle % 30), 0, 0);

    let cursor = new Date(bonusDate.getTime());
    for (let i = 0; i < extraSnippets.length; i++) {
      const [sender, text] = extraSnippets[i];
      cursor = new Date(cursor.getTime() + (sender === 'Alejandro' ? 9 : 3) * 60000);
      lines.push(formatWhatsAppLine(cursor, sender, text));
    }
  }

  return lines.join('\n');
}

function formatWhatsAppLine(date: Date, sender: string, text: string): string {
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = String(date.getFullYear()).slice(-2);
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'p. m.' : 'a. m.';
  hours = hours % 12;
  if (hours === 0) hours = 12;

  return `${day}/${month}/${year}, ${hours}:${minutes} ${period} - ${sender}: ${text}`;
}
