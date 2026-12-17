// Project-level credits live here. Each cut points to an existing film, not a duplicate upload.
const projects = [
  {
    id: 'peeta',
    title: 'Peeta 葛格片頭',
    field: 'Motion',
    role: 'Concept · Motion design · VFX · Editing',
    cuts: [['peeta-intro', 'Title sequence']],
    cover: 'peeta',
    brief: 'Introduce a fitness channel in under nine seconds.',
    process:
      'I cut between running, training and food, using the glass lettering as a moving frame for the footage. The verbs set the pace of the edit.',
    result: 'An opening sequence that moves from a street race to a full-screen title.',
  },
  {
    id: 'production',
    title: '播客死透 EP12',
    field: 'Production',
    role: 'STR Network · Production coordination',
    brief: 'Coordinate a talk show episode built around a guest in character as Osamu Dazai.',
    process:
      'I booked the camera and makeup teams, managed the shoot schedule and logistics, then coordinated review and delivery with the editor.',
    result: 'Released on December 17, 2026. My first credited production assignment.',
  },
  {
    id: 'alfred',
    title: 'Alfred',
    field: 'Development',
    role: 'iOS development · Interface design · Motion',
    cuts: [
      ['alfred-features', 'Features'],
      ['alfred-notify', 'Notifications'],
      ['alfred-logo', 'Logo'],
    ],
    cover: 'alfred',
    brief: 'Make planning a day feel manageable for people with ADHD.',
    process:
      'I built the app in SwiftUI, using Supabase for accounts and sync. I designed the interface and icons, then animated the same elements for the launch films.',
    result: 'A personal assistant for iPhone, iPad and Apple Watch. Available on the App Store.',
    link: ['https://apps.apple.com/tw/app/alfred/id6762342807', 'App Store'],
  },
  {
    id: 'green',
    title: '綠燈俠戒指爛透了',
    field: 'Film',
    role: 'Direction · Editing · VFX',
    cuts: [['greenlantern', 'Film']],
    cover: 'green',
    brief: 'What happens when a superpower depends entirely on the imagination of an ordinary person?',
    process:
      'I directed the short and cut the reactions around each visual effect. The timing of the reveal carries the joke.',
    result: 'A vertical comedy short with live-action effects and bilingual subtitles.',
  },
  {
    id: 'water',
    title: '打水機',
    field: 'VFX',
    role: 'Houdini simulation · Compositing',
    cuts: [
      ['water-final', 'Final'],
      ['water-01', 'Plate'],
      ['water-02', 'Simulation'],
      ['water-03', 'Particles'],
    ],
    cover: 'water',
    brief: 'Replace a lighter’s flame with a tiny jet of water.',
    process:
      'I matched the source of the fluid to the lighter, shaped the flow in Houdini and composited it over the original shot in After Effects.',
    result:
      'Switch between the plate, the simulation and the final composite. Drag across Compare to inspect the change.',
  },
  {
    id: 'frank',
    title: '鞋鬼法蘭克',
    field: 'Film',
    role: 'Writing · Direction · Camera · Editing · VFX',
    cuts: [['frank', 'Film']],
    cover: 'frank',
    brief: 'His roommate died and still won’t move out. What would an interview about that sound like?',
    process:
      'I wrote and directed the short as a mockumentary. The interview setup lets the characters treat an impossible living arrangement as an everyday inconvenience.',
    result: 'A two-and-a-half-minute ghost story told straight.',
  },
  {
    id: 'gym',
    title: '師大健美社動態封面',
    field: 'Motion',
    role: 'Motion design · Series identity',
    cuts: [
      ['gym-01', 'Club'],
      ['gym-02', 'Welcome'],
      ['gym-03', 'Class'],
      ['gym-04', 'Talk'],
    ],
    brief: 'Give a student club a recognizable presence across a season of posts.',
    process:
      'The group changes from post to post. Yellow outlines, oversized type and a short loop tie the covers together.',
    result: 'Four animated covers for club announcements, a joint welcome, a class and a talk.',
  },
  {
    id: 'okinawa',
    title: '沖繩',
    field: 'Film',
    role: 'Direction · Editing · Kinetic type',
    cuts: [['okinawa', 'Film']],
    cover: 'okinawa',
    brief: 'Cut a three-day trip into a vertical travel film.',
    process:
      'Split frames hold several moments at once. Large type punctuates the cuts between the ship and the streets of Naha.',
    result: 'A 77-second travel diary.',
  },
  {
    id: 'suit',
    title: '鋼鐵人著裝 VFX',
    field: 'VFX',
    role: 'Blender · After Effects · Compositing',
    cuts: [
      ['ironman-final', 'Final'],
      ['ironman-breakdown', 'Breakdown'],
    ],
    brief: 'Make a suit assemble over a moving body.',
    process:
      'The breakdown separates the live plate, the isolated performance and the animated armor before showing the composite.',
    result: 'A short effects study with a layer-by-layer breakdown.',
  },
];
