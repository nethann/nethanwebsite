/**
 * The archive's catalogue. This is the only file to edit when adding, removing, reordering or
 * updating a project: the order here is the order in the index.
 *
 * Only `id`, `title`, `categories`, `label`, `summary` and `exhibit` are required.
 * Everything else is optional, and what is left out is not shown. See docs/engineering-archive.md.
 */
export type CategoryId = 'software' | 'electronics' | 'fabrication';
/** The filters above the index. */
export const categories: { id: CategoryId; name: string }[] = [
  { id: 'software', name: 'Software' },
  { id: 'electronics', name: 'Electronics' },
  { id: 'fabrication', name: '3D Printing' },
];

export type Picture = { src: string; alt: string; caption?: string; /** Pixels that must not be cropped or enlarged, such as a diagram. */ diagram?: boolean };
export type Film = { src: string; poster: string; alt: string; caption?: string };
export type Exhibit =
  /** An interactive object from models.ts. */
  | { kind: 'model'; model: 'robot' | 'gears' | 'pyramid' | 'aiy' | 'motor'; note?: string }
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
  categories: CategoryId[];
  /** The small word beside the name in the index. */
  label: string;
  /** One or two sentences, shown under the preview. */
  summary: string;
  /** Longer text for the opened project. */
  overview?: string;
  year?: string;
  status?: string;
  /** Searchable, and offered in the technology filter. */
  technologies?: string[];
  exhibit: Exhibit;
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
    id: 'distance-robot', title: 'Distance Sensing Robot', subtitle: 'A small rover that looks where it is going', categories: ['electronics'], label: 'Electronics', year: '2021',
    summary: 'A rover that measures the distance ahead while it drives, and turns left or right before it hits something.',
    overview: 'The robot reads the distance ahead for as long as it is moving. When an object blocks the way it turns left or right before contact, then carries on. It can also be programmed to follow set directions.',
    technologies: ['Arduino', 'Ultrasonic sensing', 'Bluetooth'],
    exhibit: { kind: 'model', model: 'robot', note: 'Redrawn in 3D from the circuit diagram. The original body was cardboard.' },
    objective: 'Drive without hitting anything, using one distance sensor.',
    process: ['Tested one motor on a breadboard, with its speed typed in from a laptop.', 'Fitted two motors, batteries and the distance sensor into a cardboard body.', 'Combined driving and sensing, so the robot keeps measuring while it moves.'],
    architecture: [{ step: 'HC-SR04', detail: 'Sends a pulse, times the echo' }, { step: 'Arduino Uno', detail: 'Turns time into distance, decides' }, { step: 'Gear motors', detail: 'Straight on, left or right' }],
    parts: ['Arduino Uno', 'HC-SR04 ultrasonic sensor', 'HC-06 Bluetooth module', '10 kΩ and 20 kΩ resistors', 'Two gear motors', 'Batteries', 'Cardboard body'],
    specs: [['Trigger pin', '8'], ['Echo pin', '9'], ['Bluetooth receive line', 'Through a 10k and 20k divider']],
    gallery: [{ film: true, src: 'film/robot.mp4', poster: 'film/robot.jpg', alt: 'The robot driving across a wooden floor', caption: 'The real robot, avoiding a wall at home' }, pic('robot-circuit', 'Wiring diagram: HC-SR04, HC-06 and Arduino Uno', 'Circuit of the sensor and the Bluetooth module', true)],
  },
  {
    id: 'sermonsnips', title: 'SermonSnips', subtitle: 'Short clips from long sermons', categories: ['software'], label: 'Software', year: '2026',
    summary: 'Upload a sermon and get short vertical clips back, captioned and framed on whoever is speaking.',
    overview: 'SermonSnips takes a video file or a YouTube link, transcribes it, picks out the strongest moments and renders each one as a clip. Every clip follows the speaker’s face, carries burned-in captions, and comes with a title, a quote and suggested hashtags.',
    technologies: ['React', 'Node.js', 'Python', 'FFmpeg', 'Firebase', 'Tailwind CSS'],
    exhibit: { kind: 'screen', screen: 'sermonsnips', note: ILLUSTRATION },
    architecture: [{ step: 'Upload', detail: 'A file or a YouTube link' }, { step: 'Transcribe', detail: 'With each speaker told apart' }, { step: 'Find moments', detail: 'AI analysis, with an optional prompt' }, { step: 'Track faces', detail: 'A separate Python service' }, { step: 'Render', detail: 'FFmpeg, several clips at once' }],
    challenges: [{ problem: 'A wide church video has to become a tall clip.', solution: 'Speakers are matched to faces, and the crop follows the one who is talking.' }, { problem: 'Automatic framing sometimes picks the wrong person.', solution: 'Portrait clips are checked before delivery and rendered once more if they fail. A clip that still fails is held back.' }],
    repo: 'nethann/SermonSnips', repoPrivate: true, live: { url: 'https://sermonsnips.com', label: 'Visit sermonsnips.com' },
  },
  {
    id: 'gear-sculpture', title: 'Gear Kinetic Sculpture', subtitle: 'Neighbors that turn in opposite directions', categories: ['fabrication'], label: 'Fabrication', year: '2021',
    summary: 'A train of patterned gears, drawn in Inkscape and prototyped in acrylic, where every neighbor turns the other way.',
    overview: 'Each gear has its own cut-out pattern, and all of them share one tooth size so that any two can mesh. Turn one and the rest follow, each in the opposite direction to the gear beside it.',
    technologies: ['Inkscape'],
    exhibit: { kind: 'model', model: 'gears', note: 'Redrawn in 3D. The finishes other than the first are previews of how a print could look.' },
    objective: 'Make a sculpture whose parts visibly turn both ways from a single push.',
    process: ['Drew the gears and their patterns in Inkscape.', 'Prototyped the set in acrylic.', 'Pinned the gears in place and turned the train by hand.'],
    gallery: [{ film: true, ...film('gears-turning', 'Hands turning a train of patterned gears', 'The real gears, brightened slightly from a dark recording') }, pic('gears-photo', 'Four patterned gears meshing on a clear sheet', 'Gears laid out on the sheet')],
  },
  {
    id: 'reptrace', title: 'RepTrace', subtitle: 'A clip that counts repetitions', categories: ['electronics', 'software'], label: 'Electronics', year: '2026', status: 'Under development',
    summary: 'A clip for gym machines that counts each rep, times it, measures how far the weight moved and sends it all to a phone.',
    overview: 'The clip rides on a gym machine. You choose the machine and the weight on the clip itself, then start lifting. A Flutter app receives each rep over Bluetooth and keeps the history. A set begins once a second rep confirms it.',
    technologies: ['Arduino', 'Flutter', 'Bluetooth'],
    exhibit: { kind: 'screen', screen: 'reptrace', note: 'Illustration of the signal. The hardware is not shown yet.' },
    architecture: [{ step: 'Clip', detail: 'Senses the movement of the weight' }, { step: 'Firmware', detail: 'Finds reps, times and measures them' }, { step: 'Bluetooth LE', detail: 'One line of text per rep' }, { step: 'Phone app', detail: 'Live set, history and progress' }],
    specs: [['Lift machines', 'Travel in centimeters'], ['Arm machines', 'Swing in degrees'], ['After each set', 'Reps, average time and consistency']],
    repo: 'nethann/RepTrace', repoPrivate: true,
  },
  {
    id: 'pyramid-lights', title: 'Pyramid Lights', subtitle: 'A laser-cut lamp with three patterns', categories: ['electronics', 'fabrication'], label: 'Electronics', year: '2020',
    summary: 'A laser-cut wooden pyramid with LEDs in its faces, programmed with three light patterns.',
    overview: 'The faces are laser-cut wood with colored LEDs set into them. Inside, strips of copper tape take the place of most of the wiring, and an Arduino runs three light patterns.',
    technologies: ['Arduino', 'Laser cutting', 'Soldering'],
    exhibit: { kind: 'model', model: 'pyramid', note: 'Redrawn in 3D from photographs. Its light pattern is an example, not one of the three originals.' },
    parts: ['Arduino', 'Colored LEDs', 'Copper tape', 'Laser-cut wood panels', 'Jumper wires'],
    gallery: [pic('pyramid-lit', 'A wooden pyramid with blue, white, orange and red LEDs lit, wired to an Arduino', 'Lit, with the Arduino behind the open side'), pic('pyramid-inside', 'The back of the panels, with copper tape and soldered LEDs', 'Copper tape and solder on the inside')],
  },
  {
    id: 'gtwalkthrough', title: 'GTWalkThrough', subtitle: 'Walking around the construction', categories: ['software'], label: 'Software', year: '2025',
    summary: 'A campus map for Georgia Tech that routes people around construction reported by other students.',
    overview: 'Students report new, moved or finished construction zones. Administrators check each report before it appears. The map then shows what is blocked and suggests another way to walk. A team project.',
    technologies: ['Python', 'Django', 'Google Maps API'],
    exhibit: { kind: 'screen', screen: 'gtwalkthrough', note: ILLUSTRATION },
    objective: 'Help students and staff cross campus while large parts of it are being rebuilt.',
    architecture: [{ step: 'Report', detail: 'Any student' }, { step: 'Review', detail: 'Approved or rejected by an administrator' }, { step: 'Map', detail: 'Blocked paths are marked' }, { step: 'Route', detail: 'An alternative way is suggested' }],
    repo: 'nakulshah04/GTWalkThrough',
  },
  {
    id: 'google-aiy', title: 'Google AIY Vision', subtitle: 'A cardboard camera that reads faces', categories: ['electronics'], label: 'Electronics', year: '2022',
    summary: 'A Google AIY kit, built and programmed so that its button changes color with the expression on your face.',
    overview: 'The camera in the front of the cardboard cube looks for a face. The light in the button on top changes color depending on the expression it detects.',
    technologies: ['Google AIY', 'Computer vision'],
    exhibit: { kind: 'model', model: 'aiy', note: 'Redrawn in 3D from photographs. The colors are examples.' },
    parts: ['Google AIY Vision kit', 'Camera', 'Light-up button', 'Cardboard case'],
    gallery: [pic('aiy-front', 'A small cardboard cube with a camera lens in its face', 'Closed'), pic('aiy-back', 'The open back of the cube, showing the boards, ribbon cable and button', 'From behind, with the case open')],
  },
  {
    id: 'vintage-computer', title: 'Vintage Computer', subtitle: 'A desktop from another decade', categories: ['fabrication'], label: 'Digital model', year: '2023',
    summary: 'A desktop computer from the age of floppy drives, modelled in Blender down to the vents and cables.',
    technologies: ['Blender'],
    exhibit: { kind: 'picture', pictures: [pic('computer-front', 'Clay render of a vintage desktop computer, front view', 'Front'), pic('computer-back', 'The same computer from behind, with its cables', 'Back')] },
  },
  {
    id: 'systemcleaner', title: 'systemCleaner', subtitle: 'A tidy Windows machine in one click', categories: ['software'], label: 'Software', year: '2025',
    summary: 'A small Windows utility that clears temp folders and empties the recycle bin, and logs every file it touches.',
    overview: 'It lists what is in three temporary folders, deletes what it can and empties the recycle bin without asking twice. Everything it does appears in a scrolling log. It is packaged as a single file, so there is nothing to install.',
    technologies: ['Python', 'Tkinter', 'PyInstaller'],
    exhibit: { kind: 'screen', screen: 'systemcleaner', note: 'Code from the repository' },
    challenges: [{ problem: 'Windows locks files that are in use.', solution: 'Locked items are skipped and noted in the log, so one busy file does not stop the rest.' }],
    specs: [['Folders', 'Temp, SystemTemp, LocalAppTemp'], ['Runs on', 'Windows']],
    repo: 'nethann/systemCleaner',
  },
  {
    id: 'cardboard-prototype', title: 'Cardboard Rover Prototype', subtitle: 'The robot before it was a robot', categories: ['electronics'], label: 'Electronics', year: '2021',
    summary: 'The step before the finished robot: motors, batteries and a distance sensor in a body made from cardboard found at home.',
    overview: 'The ultrasonic sensor was programmed to read distance, batteries powered the Arduino, and a cardboard box held it all together.',
    technologies: ['Arduino', 'Ultrasonic sensing'],
    exhibit: { kind: 'film', film: film('cardboard', 'An open cardboard box with an Arduino, wires and AA batteries inside') },
    parts: ['Arduino Uno', 'Ultrasonic sensor', 'Two motors', 'AA batteries', 'Cardboard'],
    specs: [['Motor signal pins', '9 and 10']],
    gallery: [pic('cardboard-circuit', 'Schematic of an Arduino Uno driving two motors from pins 9 and 10', 'Motor schematic', true)],
  },
  {
    id: 'motor-test', title: 'Arduino Motor Test', subtitle: 'One motor, any speed', categories: ['electronics'], label: 'Electronics', year: '2021',
    summary: 'The first working piece of the robot: a gear motor whose speed is typed in from a laptop.',
    overview: 'A gear motor on a breadboard, driven through a transistor. Type a number and the motor turns at that speed. It was the first step toward the distance sensing robot.',
    technologies: ['Arduino'],
    exhibit: { kind: 'film', film: film('motor-test', 'A yellow gear motor turning beside a breadboard') },
    parts: ['Arduino Uno', 'Gear motor', 'Transistor', 'Diode', 'Breadboard'],
    gallery: [pic('motor-circuit', 'Breadboard diagram of an Arduino Uno, a transistor, a diode and a gear motor', 'Breadboard layout', true)],
  },
  {
    id: 'servo-motor', title: 'Robot Motor Model', subtitle: 'The part that turns the wheels', categories: ['fabrication'], label: 'Digital model', year: '2020',
    summary: 'A digital model of the yellow gear motor that turns the wheels of the distance sensing robot.',
    technologies: ['Blender'],
    exhibit: { kind: 'model', model: 'motor', note: 'Interactive redraw. The original Blender render is below.' },
    gallery: [pic('motor-render', 'Render of a yellow gear motor', 'The original render, 2020')],
  },
  {
    id: 'gtmoviestore', title: 'GTMovieStore', subtitle: 'A storefront for films', categories: ['software'], label: 'Software', year: '2025',
    summary: 'A movie storefront with search, reviews, a cart and order history.',
    overview: 'Visitors search and filter films, read and write reviews, collect films in a cart and look back at earlier orders. A team project.',
    technologies: ['Python', 'Django', 'SQLite', 'Bootstrap'],
    exhibit: { kind: 'screen', screen: 'gtmoviestore', note: ILLUSTRATION },
    repo: 'nakulshah04/GTMovieStore',
  },
  {
    id: 'bulkville', title: 'Bulkville', subtitle: 'A playable town', categories: ['fabrication', 'software'], label: 'Game', year: '2023',
    summary: 'A complete Roblox game, built with original models and meshes.',
    technologies: ['Roblox Studio', 'Lua', 'Blender'],
    exhibit: { kind: 'picture', pictures: [pic('bulkville', 'A low-poly town with a campsite and colored trees', 'The campsite'), pic('bulkville-2', 'A low-poly street with a car wash', 'The car wash')] },
    live: { url: 'https://www.roblox.com/games/8764010653/Bulkville', label: 'Play on Roblox' },
  },
  {
    id: 'beach-models', title: 'Low-Poly Beach', subtitle: 'A commission, then a scene', categories: ['fabrication'], label: 'Digital model', year: '2022',
    summary: 'A windmill and a boat modelled on commission for a Roblox project, then set on a beach with a palm tree.',
    technologies: ['Blender', 'Roblox Studio'],
    exhibit: { kind: 'picture', pictures: [pic('beach', 'A low-poly beach with a windmill and palm trees at sunset', 'The finished scene')] },
    gallery: [pic('windmill', 'Clay render of a windmill', 'Windmill'), pic('boat', 'Clay render of a small boat', 'Boat'), pic('palm', 'Clay render of a palm tree', 'Palm tree'), pic('beach-2', 'The same beach from another side', 'Another view')],
  },
  {
    id: 'cabin-bedroom', title: 'Cabin Bedroom', subtitle: 'Dark wood at sunset', categories: ['fabrication'], label: 'Digital model', year: '2021',
    summary: 'A luxury cabin interior, modelled and lit in Blender with a sunset outside the window.', technologies: ['Blender'],
    exhibit: { kind: 'picture', pictures: [pic('cabin', 'Render of a dark wood bedroom at dusk')] },
  },
  {
    id: 'living-room', title: 'Evening Living Room', subtitle: 'With a cup of tea on the table', categories: ['fabrication'], label: 'Digital model', year: '2021',
    summary: 'A quiet living room in warm evening light, with a cup of tea on the table.', technologies: ['Blender'],
    exhibit: { kind: 'picture', pictures: [pic('living', 'Render of a living room in warm evening light')] },
  },
  {
    id: 'low-poly-obby', title: 'Low-Poly Obby', subtitle: 'The start of an obstacle course', categories: ['fabrication'], label: 'Digital model', year: '2022',
    summary: 'The spawn area of a Roblox obstacle course, with trees and sand in an open beach setting.', technologies: ['Roblox Studio', 'Blender'],
    exhibit: { kind: 'picture', pictures: [pic('lobby', 'A low-poly beach town with a lighthouse at sunset', 'Spawn lobby'), pic('obby', 'A red beach hut among palm trees', 'The open area')] },
    gallery: [pic('obby-2', 'A shop front with glowing windows and a barrel', 'A shop front')],
  },
  {
    id: 'hot-air-balloons', title: 'Hot Air Balloons', subtitle: 'Made for an art project', categories: ['fabrication'], label: 'Digital model', year: '2021',
    summary: 'Pastel balloons among paper-soft clouds, modelled for an art project.', technologies: ['Blender'],
    exhibit: { kind: 'picture', pictures: [pic('balloons', 'Render of pastel hot air balloons among clouds')] },
    gallery: [pic('balloons-clear', 'The same balloons without clouds', 'Without the clouds')],
  },
  {
    id: 'mushroom-forest', title: 'Mushroom Forest', categories: ['fabrication'], label: 'Digital model', year: '2021',
    summary: 'A small forest at night, lit by its own mushrooms.', technologies: ['Blender'],
    exhibit: { kind: 'picture', pictures: [pic('mushroom', 'Render of glowing mushrooms in a night forest')] },
  },
  {
    id: 'vinyl-figure', title: 'Vinyl Figure', subtitle: 'In the style of a Funko Pop', categories: ['fabrication'], label: 'Digital model', year: '2020',
    summary: 'A first attempt at a collectible figure in the style of Funko Pop.', technologies: ['Blender'],
    exhibit: { kind: 'picture', pictures: [pic('figure', 'Render of a large-headed vinyl figure in purple light')] },
  },
  {
    id: 'hill-billy', title: 'Hill Billy', categories: ['fabrication'], label: 'Digital model', year: '2020',
    summary: 'A sleepy yellow character, modelled in Blender.', technologies: ['Blender'],
    exhibit: { kind: 'picture', pictures: [pic('hillbilly', 'Render of a round yellow character with blue hair')] },
  },
  {
    id: 'first-room', title: 'Room 1001', subtitle: 'Learning light and materials', categories: ['fabrication'], label: 'Digital model', year: '2020',
    summary: 'One of the first renders, made to learn how materials and lighting work together.', technologies: ['Blender'],
    exhibit: { kind: 'picture', pictures: [pic('first-room', 'Render of a glass on a wooden table under a neon sign')] },
  },
];

export const byId = Object.fromEntries(projects.map((p) => [p.id, p])) as Record<string, Project>;
export const technologies = [...new Set(projects.flatMap((p) => p.technologies ?? []))].sort((a, b) => a.localeCompare(b));
export const poster = (id: string) => `${A}poster/${id}.jpg`;
