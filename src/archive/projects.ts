/**
 * The archive's catalogue. This is the only file to edit when adding, removing, reordering or
 * updating a project: the order here is the order in the index.
 *
 * Only `id`, `title`, `categories`, `summary` and `exhibit` are required.
 * Everything else is optional, and what is left out is not shown. See docs/engineering-archive.md.
 */
import type { LightName } from './lights';

export type CategoryId = 'software' | 'electronics' | 'fabrication';
/** The filters above the index. */
export const categories: { id: CategoryId; name: string }[] = [
  { id: 'software', name: 'Software' },
  { id: 'electronics', name: 'Electronics' },
  { id: 'fabrication', name: '3D Printing' },
];

export type Picture = { src: string; alt: string; caption?: string; /** Pixels that must not be cropped or enlarged, such as a diagram. */ diagram?: boolean };
export type Film = { src: string; poster: string; alt: string; caption?: string; /** Worth hearing: waits for the play button and keeps its sound. */ sound?: boolean };
export type Exhibit =
  /** An interactive object from models.ts. */
  | { kind: 'model'; model: 'robot' | 'pyramid' | 'aiy' | 'kintsugi' | 'organizer' | 'bust' | 'pedalboard' | 'joe'; note?: string }
  /** A drawn screen from screens.ts. */
  | { kind: 'screen'; screen: string; note?: string }
  /** One picture, or two standing one behind the other. */
  | { kind: 'picture'; pictures: Picture[] }
  | { kind: 'film'; film: Film };

export type Project = {
  /** Also the address of the project: /engineering/#id */
  id: string;
  title: string;
  subtitle?: string;
  /** The first one is named in the index. */
  categories: CategoryId[];
  /** One or two sentences, shown under the preview. */
  summary: string;
  /** Longer text for the opened project. */
  overview?: string;
  year?: string;
  status?: string;
  /** Searchable, and offered in the technology filter. */
  technologies?: string[];
  exhibit: Exhibit;
  /** How the showcase is lit: a name from lights.ts. */
  light?: LightName;
  objective?: string;
  /** Steps in order. */
  process?: string[];
  challenges?: { problem: string; solution: string }[];
  outcome?: string;
  /** A software pipeline, or the path a signal takes. */
  architecture?: { step: string; detail?: string }[];
  /** Bill of materials. */
  parts?: string[];
  /** Any facts for this kind of project: dimensions, filament, print time, pins, licence. */
  specs?: [name: string, value: string][];
  gallery?: (Picture | (Film & { film: true }))[];
  /** 'owner/name'. Public repositories also show their language and last update from GitHub. */
  repo?: string; /** Leaves out the GitHub link until the repository is public. */ repoPrivate?: boolean;
  live?: { url: string; label: string };
  links?: { url: string; label: string }[];
  /** Files in public/, for example { file: 'archive/files/gear.stl', label: 'Gear, STL' }. */
  files?: { file: string; label: string }[];
};

const A = 'archive/';
const pic = (name: string, alt: string, caption?: string, diagram = false): Picture => ({ src: `${A}${name}.jpg`, alt, caption, diagram });
const film = (name: string, alt: string, caption?: string): Film => ({ src: `${A}${name}.mp4`, poster: `${A}${name}.jpg`, alt, caption });
const ILLUSTRATION = 'Illustration of the idea, not a screenshot';

export const projects: Project[] = [
  {
    id: 'joe', title: 'Joe', subtitle: 'The AI assistant on my desk', categories: ['electronics', 'software', 'fabrication'], year: '2026',
    summary: 'A small desk robot that lives inside a 3D-printed retro TV. Say “Hey Joe”, ask for something, and he answers out loud.',
    overview: 'You say “Hey Joe” and ask for something, and he answers out loud while his animated face reacts on a round touchscreen. He can set timers and reminders, answer questions, and show how much of my Claude and ChatGPT usage I have left. He also has a playful side: he giggles when you poke him and gets dizzy when you shake him. My computer is his brain, so I can keep teaching him new skills without building a new robot.',
    technologies: ['ESP32', 'Speech recognition', '3D printing'],
    light: 'slate',
    exhibit: { kind: 'model', model: 'joe', note: 'The original case model, with his face redrawn from a photograph. Click or tap to poke him, or drag quickly from side to side to shake him.' },
    architecture: [{ step: 'Hey Joe', detail: 'The robot is the face, ears and voice' }, { step: 'USB cable', detail: 'One cable to my computer' }, { step: 'Speech to text', detail: 'A program on my PC writes down what I said' }, { step: 'Think', detail: 'It does the task, or asks Claude for the answer' }, { step: 'Answer', detail: 'Out loud, while his face reacts' }],
    process: ['Came up with the idea and chose the designs.', 'Wrote the code and modeled the case.', 'Tested him on real hardware.'],
    parts: ['Waveshare ESP32-S3 board with a 1.46-inch round touchscreen', 'Shell, orange PLA', 'Front, cradle and four legs, white PLA', 'Two knobs, red PLA', 'Six M3 screws and brass inserts'],
    specs: [['Case', '90 × 66 mm front'], ['Connection', 'One USB cable']],
    gallery: [{ film: true, sound: true, src: 'film/joe.mp4', poster: 'film/joe.jpg', alt: 'Video tour of Joe on a desk: he sets a timer, opens YouTube, shows Claude and ChatGPT usage, plays music and shows a clock', caption: 'Meet Joe. Press play, with sound' }, pic('joe-front', 'Joe from the front on a desk mat: an orange 3D-printed TV with a cream front, two red knobs and a smiling cartoon face on its round screen', 'Joe on my desk'), pic('joe-side', 'Joe from the side, leaning back on small legs, with a cable running behind him', 'From the side, with his one cable')],
  },
  {
    id: 'distance-robot', title: 'Distance Sensing Robot', subtitle: 'A small rover that looks where it is going', categories: ['electronics'], year: '2021',
    summary: 'A rover that measures the distance ahead while it drives, and turns left or right before it hits something.',
    overview: 'The robot reads the distance ahead for as long as it is moving. When an object blocks the way it turns left or right before contact, then carries on. It can also be programmed to follow set directions.',
    technologies: ['Arduino', 'Ultrasonic sensing', 'Bluetooth'],
    light: 'slate',
    exhibit: { kind: 'model', model: 'robot', note: 'Redrawn in 3D from the circuit diagram and footage, with its cardboard body.' },
    objective: 'Drive without hitting anything, using one distance sensor.',
    process: ['Tested one motor on a breadboard, with its speed typed in from a laptop.', 'Fitted two motors, batteries and the distance sensor into a cardboard body.', 'Combined driving and sensing, so the robot keeps measuring while it moves.'],
    architecture: [{ step: 'HC-SR04', detail: 'Sends a pulse, times the echo' }, { step: 'Arduino Uno', detail: 'Turns time into distance, decides' }, { step: 'Gear motors', detail: 'Straight on, left or right' }],
    parts: ['Arduino Uno', 'HC-SR04 ultrasonic sensor', 'HC-06 Bluetooth module', '10 kΩ and 20 kΩ resistors', 'Two gear motors', 'Batteries', 'Cardboard body'],
    specs: [['Trigger pin', '8'], ['Echo pin', '9'], ['Bluetooth receive line', 'Through a 10k and 20k divider']],
    gallery: [{ film: true, src: 'film/robot.mp4', poster: 'film/robot.jpg', alt: 'The robot driving across a wooden floor', caption: 'The real robot, avoiding a wall at home' }, pic('robot-circuit', 'Wiring diagram: HC-SR04, HC-06 and Arduino Uno', 'Circuit of the sensor and the Bluetooth module', true)],
  },
  {
    id: 'sermonsnips', title: 'SermonSnips', subtitle: 'Short clips from long sermons', categories: ['software'], year: '2026',
    summary: 'Upload a sermon and get short vertical clips back, captioned and framed on whoever is speaking.',
    overview: 'SermonSnips takes a video file or a YouTube link, transcribes it, picks out the strongest moments and renders each one as a clip. Every clip follows the speaker’s face, carries burned-in captions, and comes with a title, a quote and suggested hashtags.',
    technologies: ['React', 'Node.js', 'Python', 'FFmpeg', 'Firebase', 'Tailwind CSS'],
    light: 'slate',
    exhibit: { kind: 'screen', screen: 'sermonsnips', note: ILLUSTRATION },
    architecture: [{ step: 'Upload', detail: 'A file or a YouTube link' }, { step: 'Transcribe', detail: 'With each speaker told apart' }, { step: 'Find moments', detail: 'AI analysis, with an optional prompt' }, { step: 'Track faces', detail: 'A separate Python service' }, { step: 'Render', detail: 'FFmpeg, several clips at once' }],
    challenges: [{ problem: 'A wide church video has to become a tall clip.', solution: 'Speakers are matched to faces, and the crop follows the one who is talking.' }, { problem: 'Automatic framing sometimes picks the wrong person.', solution: 'Portrait clips are checked before delivery and rendered once more if they fail. A clip that still fails is held back.' }],
    repo: 'nethann/SermonSnips', repoPrivate: true, live: { url: 'https://sermonsnips.com', label: 'Visit sermonsnips.com' },
  },
  {
    id: 'kintsugi-planter', title: 'Kintsugi Planter', subtitle: 'A pot with its cracks in copper', categories: ['fabrication'], year: '2026',
    summary: 'A dark green planter crossed by copper cracks, after the Japanese craft of mending broken pottery with precious metal.',
    overview: 'Kintsugi repairs broken pottery with lacquer and gold, so that the mend becomes the decoration. This cachepot, a pot that holds another pot, borrows the idea: copper lines run all the way around it, set into recesses in the body. Body and inlay are two separate parts, each with its own filament.',
    technologies: ['3D printing'],
    light: 'sage',
    exhibit: { kind: 'model', model: 'kintsugi', note: 'The original model, simplified for the web.' },
    parts: ['Body, forest green PLA', 'Inlay, copper metallic PLA'],
    specs: [['Size', '108 × 108 × 84.5 mm'], ['Version', '2']],
  },
  {
    id: 'reptrace', title: 'RepTrace', subtitle: 'A clip that counts repetitions', categories: ['electronics', 'software'], year: '2026', status: 'Under development',
    summary: 'A clip for gym machines that counts each rep, times it, measures how far the weight moved and sends it all to a phone.',
    overview: 'The clip rides on a gym machine. You choose the machine and the weight on the clip itself, then start lifting. A Flutter app receives each rep over Bluetooth and keeps the history. A set begins once a second rep confirms it.',
    technologies: ['Arduino', 'Flutter', 'Bluetooth'],
    light: 'lagoon',
    exhibit: { kind: 'screen', screen: 'reptrace', note: 'Illustration of the signal. The hardware is not shown yet.' },
    architecture: [{ step: 'Clip', detail: 'Senses the movement of the weight' }, { step: 'Firmware', detail: 'Finds reps, times and measures them' }, { step: 'Bluetooth LE', detail: 'One line of text per rep' }, { step: 'Phone app', detail: 'Live set, history and progress' }],
    specs: [['Lift machines', 'Travel in centimeters'], ['Arm machines', 'Swing in degrees'], ['After each set', 'Reps, average time and consistency']],
    repo: 'nethann/RepTrace', repoPrivate: true,
  },
  {
    id: 'fluted-organizer', title: 'Fluted Organizer', subtitle: 'Three compartments and a wide bin', categories: ['fabrication'], year: '2026',
    summary: 'A desk organizer with ribbed sides, three open compartments in front and one wide bin behind.',
    technologies: ['3D printing'],
    light: 'horizon',
    exhibit: { kind: 'model', model: 'organizer', note: 'The original model, in the color set in its print file.' },
    specs: [['Size', '226.8 × 130.5 × 120 mm'], ['Filament', 'Bambu PLA Wood, brown'], ['Printer', 'Bambu Lab X2D, 0.4 mm nozzle'], ['Walls', '2'], ['Infill', '10%, gyroid'], ['Supports', 'None'], ['Version', '3']],
  },
  {
    id: 'pyramid-lights', title: 'Pyramid Lights', subtitle: 'A laser-cut lamp with three patterns', categories: ['electronics'], year: '2020',
    summary: 'A laser-cut wooden pyramid with LEDs in its faces, programmed with three light patterns.',
    overview: 'The faces are laser-cut wood with colored LEDs set into them. Inside, strips of copper tape take the place of most of the wiring, and an Arduino runs three light patterns.',
    technologies: ['Arduino', 'Laser cutting', 'Soldering'],
    light: 'night',
    exhibit: { kind: 'model', model: 'pyramid', note: 'Redrawn in 3D from photographs. Its light pattern is an example, not one of the three originals.' },
    parts: ['Arduino', 'Colored LEDs', 'Copper tape', 'Laser-cut wood panels', 'Jumper wires'],
    gallery: [pic('pyramid-lit', 'A wooden pyramid with blue, white, orange and red LEDs lit, wired to an Arduino', 'Lit, with the Arduino behind the open side'), pic('pyramid-inside', 'The back of the panels, with copper tape and soldered LEDs', 'Copper tape and solder on the inside')],
  },
  {
    id: 'bust', title: 'Portrait Bust', subtitle: 'Curly hair, glasses and a T-shirt', categories: ['fabrication'], year: '2026',
    summary: 'A head-and-shoulders bust with curly hair, glasses and a T-shirt.',
    technologies: ['3D printing'],
    light: 'gallery',
    exhibit: { kind: 'model', model: 'bust', note: 'The original model, simplified for the web. The color is chosen for display.' },
  },
  {
    id: 'gtwalkthrough', title: 'GTWalkThrough', subtitle: 'Walking around the construction', categories: ['software'], year: '2025',
    summary: 'A campus map for Georgia Tech that routes people around construction reported by other students.',
    overview: 'Students report new, moved or finished construction zones. Administrators check each report before it appears. The map then shows what is blocked and suggests another way to walk. A team project.',
    technologies: ['Python', 'Django', 'Google Maps API'],
    light: 'daylight',
    exhibit: { kind: 'screen', screen: 'gtwalkthrough', note: ILLUSTRATION },
    objective: 'Help students and staff cross campus while large parts of it are being rebuilt.',
    architecture: [{ step: 'Report', detail: 'Any student' }, { step: 'Review', detail: 'Approved or rejected by an administrator' }, { step: 'Map', detail: 'Blocked paths are marked' }, { step: 'Route', detail: 'An alternative way is suggested' }],
    repo: 'nakulshah04/GTWalkThrough',
  },
  {
    id: 'pedalboard', title: 'Pedalboard', subtitle: 'A sloped stand for guitar pedals', categories: ['fabrication'], year: '2026',
    summary: 'A small sloped pedalboard with three long slots across the top, cutouts in the sides and an open back.',
    technologies: ['OpenSCAD', '3D printing'],
    light: 'dusk',
    exhibit: { kind: 'model', model: 'pedalboard', note: 'The original model. The color is chosen for display.' },
    specs: [['Version', '4']],
  },
  {
    id: 'google-aiy', title: 'Google AIY Vision', subtitle: 'A cardboard camera that reads faces', categories: ['electronics'], year: '2022',
    summary: 'A Google AIY kit, built and programmed so that its button changes color with the expression on your face.',
    overview: 'The camera in the front of the cardboard cube looks for a face. The light in the button on top changes color depending on the expression it detects.',
    technologies: ['Google AIY', 'Computer vision'],
    light: 'lagoon',
    exhibit: { kind: 'model', model: 'aiy', note: 'Redrawn in 3D from photographs. The colors are examples.' },
    parts: ['Google AIY Vision kit', 'Camera', 'Light-up button', 'Cardboard case'],
    gallery: [pic('aiy-front', 'A small cardboard cube with a camera lens in its face', 'Closed'), pic('aiy-back', 'The open back of the cube, showing the boards, ribbon cable and button', 'From behind, with the case open')],
  },
  {
    id: 'systemcleaner', title: 'systemCleaner', subtitle: 'A tidy Windows machine in one click', categories: ['software'], year: '2025',
    summary: 'A small Windows utility that clears temp folders and empties the recycle bin, and logs every file it touches.',
    overview: 'It lists what is in three temporary folders, deletes what it can and empties the recycle bin without asking twice. Everything it does appears in a scrolling log. It is packaged as a single file, so there is nothing to install.',
    technologies: ['Python', 'Tkinter', 'PyInstaller'],
    light: 'night',
    exhibit: { kind: 'screen', screen: 'systemcleaner', note: 'Code from the repository' },
    challenges: [{ problem: 'Windows locks files that are in use.', solution: 'Locked items are skipped and noted in the log, so one busy file does not stop the rest.' }],
    specs: [['Folders', 'Temp, SystemTemp, LocalAppTemp'], ['Runs on', 'Windows']],
    repo: 'nethann/systemCleaner',
  },
  {
    id: 'random-key', title: 'Random Key', subtitle: 'A new key to practice in, every day', categories: ['software'], year: '2025',
    summary: 'A small desktop app that hands you one key a day to practice in, with a link to backing tracks for it.',
    overview: 'Press the circle and it picks one of the twelve notes, major or minor. That key stays for 24 hours, so pressing again shows the same one and the time left. The link below opens a YouTube search for backing tracks in that key.',
    technologies: ['Electron', 'JavaScript', 'Vite'],
    light: 'dusk',
    exhibit: { kind: 'screen', screen: 'randomkey', note: 'Redrawn from the app’s window' },
    specs: [['Keys', '24: twelve notes, major and minor'], ['Resets', 'Every 24 hours']],
    gallery: [pic('randomkey-window', 'The window of the app: a round Generate button, and below it the words Today’s key is D Major', 'Screenshot of the app')],
    repo: 'nethann/musicRandomKey',
  },
  {
    id: 'cardboard-prototype', title: 'Cardboard Rover Prototype', subtitle: 'The robot before it was a robot', categories: ['electronics'], year: '2021',
    summary: 'The step before the finished robot: motors, batteries and a distance sensor in a body made from cardboard found at home.',
    overview: 'The ultrasonic sensor was programmed to read distance, batteries powered the Arduino, and a cardboard box held it all together.',
    technologies: ['Arduino', 'Ultrasonic sensing'],
    light: 'sage',
    exhibit: { kind: 'film', film: film('cardboard', 'An open cardboard box with an Arduino, wires and AA batteries inside') },
    parts: ['Arduino Uno', 'Ultrasonic sensor', 'Two motors', 'AA batteries', 'Cardboard'],
    specs: [['Motor signal pins', '9 and 10']],
    gallery: [pic('cardboard-circuit', 'Schematic of an Arduino Uno driving two motors from pins 9 and 10', 'Motor schematic', true)],
  },
  {
    id: 'motor-test', title: 'Arduino Motor Test', subtitle: 'One motor, any speed', categories: ['electronics'], year: '2021',
    summary: 'The first working piece of the robot: a gear motor whose speed is typed in from a laptop.',
    overview: 'A gear motor on a breadboard, driven through a transistor. Type a number and the motor turns at that speed. It was the first step toward the distance sensing robot.',
    technologies: ['Arduino'],
    light: 'horizon',
    exhibit: { kind: 'film', film: film('motor-test', 'A yellow gear motor turning beside a breadboard') },
    parts: ['Arduino Uno', 'Gear motor', 'Transistor', 'Diode', 'Breadboard'],
    gallery: [pic('motor-circuit', 'Breadboard diagram of an Arduino Uno, a transistor, a diode and a gear motor', 'Breadboard layout', true)],
  },
  {
    id: 'gtmoviestore', title: 'GTMovieStore', subtitle: 'A storefront for films', categories: ['software'], year: '2025',
    summary: 'A movie storefront with search, reviews, a cart and order history.',
    overview: 'Visitors search and filter films, read and write reviews, collect films in a cart and look back at earlier orders. A team project.',
    technologies: ['Python', 'Django', 'SQLite', 'Bootstrap'],
    light: 'rose',
    exhibit: { kind: 'screen', screen: 'gtmoviestore', note: ILLUSTRATION },
    repo: 'nakulshah04/GTMovieStore',
  },
];

export const byId = Object.fromEntries(projects.map((p) => [p.id, p])) as Record<string, Project>;
export const technologies = [...new Set(projects.flatMap((p) => p.technologies ?? []))].sort((a, b) => a.localeCompare(b));
export const category = (p: Project) => categories.find((c) => c.id === p.categories[0])!.name;
export const poster = (id: string) => `${A}poster/${id}.jpg`;
