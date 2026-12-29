// The routine and every progression. Steps come from the Reddit post and the r/bodyweightfitness wiki.
// Anything missing can be added inside the app (Change > Add your own step), so this file rarely needs editing.

const r = (n, o = {}) => ({ n, t: 'r', ...o }); // counted in reps
const h = (n, o = {}) => ({ n, t: 'h', ...o }); // held, counted in seconds
const WIKI = 'From the Reddit wiki', POST = 'From the Reddit post', MORE = WIKI + '. More steps to come';
const MINE = 'Added for you, not from the Reddit wiki';
const first = x => 'Do first: ' + x;

export const CATS = { push: 'Push', pull: 'Pull', legs: 'Legs', core: 'Core' };

export const GOALS = [
  { id: 'dip', cat: 'push', name: 'Dip', src: WIKI, steps: [h('Parallel bar support hold'), r('Negative dip'), r('Parallel bar dip'), r('Weighted dip')] },
  { id: 'pushup', cat: 'push', name: 'Push-up', src: WIKI, steps: [r('Vertical push-up'), r('Incline push-up'), r('Full push-up'), r('Diamond push-up'), r('Pseudo planche push-up')] },
  { id: 'wpushup', cat: 'push', name: 'Weighted push-up', src: MINE, steps: [r('Weighted push-up')] },
  { id: 'ringdip', cat: 'push', name: 'Ring dip', src: WIKI, steps: [r('Ring dip'), r('Rings turned out dip')] },
  { id: 'wringdip', cat: 'push', name: 'Weighted ring dip', src: MINE, steps: [r('Weighted ring dip')] },
  { id: 'ringpushup', cat: 'push', name: 'Ring push-up', src: first('diamond push-up'), steps: [r('Rings wide push-up'), r('Rings push-up'), r('Rings turned out push-up'), r('Rings turned out pseudo planche push-up')] },
  { id: 'onearmpushup', cat: 'push', name: 'One-arm push-up', src: first('diamond push-up'), steps: [r('One-arm push-up on stairs', { side: 1 }), r('Straddle one-arm push-up', { side: 1 }), r('Full one-arm push-up', { side: 1 })] },
  { id: 'archer', cat: 'push', name: 'One-arm, archer path', src: first('diamond push-up'), steps: [r('Uneven push-up', { side: 1 }), r('Archer push-up', { side: 1 }), r('Full one-arm push-up', { side: 1 })] },
  { id: 'support', cat: 'push', name: 'Support hold', src: WIKI, steps: [h('Parallel bar support'), h('Ring support hold'), h('Rings turned out support hold')] },

  { id: 'pullup', cat: 'pull', name: 'Pull-up', src: POST, steps: [r('Pull-up')] },
  { id: 'row', cat: 'pull', name: 'Row', src: MORE, steps: [r('Vertical row'), r('Incline row'), r('Horizontal row'), r('Wide row')] },
  { id: 'frontlever', cat: 'pull', name: 'Front lever', src: WIKI, steps: [h('Tuck front lever'), h('Advanced tuck front lever'), h('Straddle front lever'), h('Full front lever')] },
  { id: 'backlever', cat: 'pull', name: 'Back lever', src: first('a comfortable German hang'), steps: [h('Tuck back lever'), h('Advanced tuck back lever'), h('Straddle back lever'), h('Full back lever')] },
  { id: 'skincat', cat: 'pull', name: 'Skin the cat', src: WIKI, steps: [h('Dead hang', { hi: 30 }), h('Inverted hang'), r('Skin the cat')] },
  { id: 'pullover', cat: 'pull', name: 'Pullover', src: first('L-sit pull-up'), steps: [r('Pullover')] },
  { id: 'pullassist', cat: 'pull', name: 'Assistance moves', src: 'From the Reddit post and wiki. Pick any, in no set order', loose: 1, steps: [r('Face pull'), h('Dead hang', { hi: 30 }), h('Chest pull or active arch hang'), r('Ice cream maker'), r('Front pull'), r('Mechanical advantage front lever pull'), r('Front lever row'), r('Front lever negative')] },

  { id: 'stepup', cat: 'legs', name: 'Deep step-up', src: POST, steps: [r('Deep step-up', { side: 1 })] },
  { id: 'squat', cat: 'legs', name: 'Squat', src: MORE, steps: [r('Assisted squat'), r('Bodyweight squat'), r('Split squat', { side: 1 }), r('Bulgarian split squat', { side: 1 })] },
  { id: 'hinge', cat: 'legs', name: 'Hinge', src: MORE, steps: [r('Romanian deadlift')] },
  { id: 'barbell', cat: 'legs', name: 'Barbell', src: 'The post rates these above bodyweight legs', loose: 1, steps: [r('Barbell squat'), r('Barbell deadlift')] },

  { id: 'lsit', cat: 'core', name: 'L-sit / V-sit', src: MORE, steps: [h('Foot-supported L-sit'), h('Tuck L-sit'), h('Advanced tuck L-sit'), h('L-sit')] },
  { id: 'wplank', cat: 'core', name: 'Weighted plank', src: POST + ': aim for 1 minute, then add weight', steps: [h('Weighted plank', { hi: 60 })] },
  { id: 'compression', cat: 'core', name: 'Compression', src: WIKI, steps: [h('Posterior chain stretch'), h('Seated compression'), h('Straight-leg compression hold'), h('Straddle compression hold')] },
  { id: 'bodyline', cat: 'core', name: 'Bodyline', src: MORE, steps: [h('Plank', { hi: 60 })] },
];

// Every changeable place in the routine. `sets` is the post's number, or the low end of its range.
export const SLOTS = {
  push1: { cat: 'push', role: 'Primary', sets: 5, days: 'Push 1 and 2', goal: 'dip', step: 2 },
  push2: { cat: 'push', role: 'Secondary', sets: 5, days: 'Push 1 and 2', goal: 'pushup', step: 2 },
  pushA: { cat: 'push', role: 'Assistance', sets: 3, range: '3 to 5 sets', days: 'Push 1 only', goal: 'pushup', step: 3 },
  pull1: { cat: 'pull', role: 'Primary', sets: 5, days: 'Pull 1 and 2', goal: 'pullup', step: 0 },
  pull2: { cat: 'pull', role: 'Secondary', sets: 5, days: 'Pull 1 and 2', goal: 'frontlever', step: 0 },
  pullA: { cat: 'pull', role: 'Assistance', sets: 5, days: 'Pull 1 and 2', goal: 'row', step: 2 },
  legs1: { cat: 'legs', role: 'Primary', sets: 5, days: 'Legs 1 and 2', goal: 'stepup', step: 0 },
  core: { cat: 'core', role: 'Core', sets: 3, days: 'Every push and legs workout', goal: 'lsit', step: 1 },
};

// Fixed parts of the routine: not on a progression.
export const FIXED = {
  max: { ex: 'Max pull-ups', label: 'Pull-ups', role: 'Max reps', mode: 'max', sets: 3, note: '2 to 3 sets, stop before failure' },
  fail: { ex: 'Max pull-ups', label: 'Pull-ups', role: 'To failure', mode: 'fail', sets: 1, note: '1 set to failure' },
  plyo: { ex: 'Plyometrics', label: 'Plyometrics', role: 'Optional', mode: 'opt', sets: 3, note: 'Optional, jump squats or similar' },
};

const PUSH = { kind: 'push', name: 'Push' }, PULL = { kind: 'pull', name: 'Pull' }, LEGS = { kind: 'legs', name: 'Legs' };
// Six workouts in the post's order. They are not tied to weekdays: you give each one its date.
export const PLAN = [
  { ...PUSH, full: 'Push 1', items: ['push1', 'push2', 'pushA', 'max', 'core'] },
  { ...PULL, full: 'Pull 1', items: ['pull1', 'pull2', 'pullA', 'fail'] },
  { ...LEGS, full: 'Legs 1', items: ['legs1', 'plyo', 'max', 'core'] },
  { ...PUSH, full: 'Push 2', items: ['push1', 'push2', 'max', 'core'] },
  { ...PULL, full: 'Pull 2', items: ['pull1', 'pull2', 'pullA', 'fail'] },
  { ...LEGS, full: 'Legs 2', items: ['legs1', 'plyo', 'max', 'core'] },
];

export const WARM = {
  push: [['Wrist preparation', '2 min'], ['Parallel bar support', '30 s hold'], ['Incline push-up', '10 easy reps'], ['Negative dip', '5 slow reps']],
  pull: [['Wrist preparation', '2 min'], ['Dead hang', '30 s hold'], ['Vertical row', '10 easy reps'], ['Pull-up', '3 easy reps']],
  legs: [['Posterior chain stretch', '30 s hold'], ['Assisted squat', '10 easy reps'], ['Bodyweight squat', '10 reps'], ['Deep step-up', '3 easy reps each side']],
};

// Drawing: [small tile, first picture, second picture, first label, second label]
const two = (s, t, a, b, la, lb) => [`${s}-${t}`, `${s}-${a}`, `${s}-${b}`, la, lb], one = x => [x, x];
const DIP = two('dip', 3, 1, 3, 'Top', 'Bottom'), PU = two('pull-up', 1, 3, 1, 'Bottom', 'Top'), ROW = two('inverted-row', 3, 3, 1, 'Bottom', 'Top');
export const ART = {
  'Parallel bar support hold': one('dip-1'), 'Parallel bar support': one('dip-1'), 'Negative dip': DIP, 'Parallel bar dip': DIP,
  'Ring dip': one('ring-dip-1'), 'Weighted ring dip': one('weighted-ring-dip-1'), 'Weighted push-up': two('weighted-push-up', 1, 3, 1, 'Top', 'Bottom'),
  'Weighted dip': two('weighted-dip', 1, 1, 3, 'Top', 'Bottom'),
  'Vertical push-up': two('wall-push-up', 1, 1, 3, 'Top', 'Bottom'), 'Incline push-up': two('incline-push-up', 1, 1, 3, 'Top', 'Bottom'),
  'Full push-up': two('push-up', 1, 1, 3, 'Top', 'Bottom'), 'Diamond push-up': two('diamond-push-up', 1, 3, 1, 'Top', 'Bottom'),
  'Archer push-up': two('archer-push-up', 1, 1, 3, 'One side', 'Other side'),
  'Pull-up': PU, 'Max pull-ups': PU, 'Vertical row': two('doorway-row', 3, 3, 1, 'Start', 'Finish'), 'Incline row': ROW, 'Horizontal row': ROW, 'Wide row': ROW,
  'Dead hang': one('dead-hang-1'), 'Face pull': two('face-pull', 1, 3, 1, 'Start', 'Finish'),
  'Deep step-up': two('step-up', 1, 1, 2, 'Start', 'Top'), 'Plyometrics': two('jump-squat', 3, 3, 1, 'Load', 'Jump'),
  'Assisted squat': two('bodyweight-squat', 1, 3, 1, 'Top', 'Bottom'), 'Bodyweight squat': two('bodyweight-squat', 1, 3, 1, 'Top', 'Bottom'),
  'Split squat': two('split-squat', 1, 3, 1, 'Top', 'Bottom'), 'Bulgarian split squat': two('bulgarian-split-squat', 1, 3, 1, 'Top', 'Bottom'),
  'Romanian deadlift': two('romanian-deadlift', 3, 1, 3, 'Top', 'Bottom'),
  'Tuck L-sit': one('l-sit-hold-3'), 'Advanced tuck L-sit': one('l-sit-hold-2'), 'L-sit': one('l-sit-hold-1'),
  'Plank': one('plank-1'), 'Weighted plank': one('plank-1'), 'Posterior chain stretch': one('seated-forward-fold-stretch-1'),
  'Warm-up': one('arm-circles-1'),
};
// Swapped in once weight is added.
export const ART_KG = {
  'Parallel bar dip': ART['Weighted dip'], 'Ring dip': ART['Weighted ring dip'], 'Full push-up': two('weighted-push-up', 1, 3, 1, 'Top', 'Bottom'),
  'Pull-up': two('weighted-pull-up', 1, 3, 1, 'Bottom', 'Top'), 'Max pull-ups': two('weighted-pull-up', 1, 3, 1, 'Bottom', 'Top'),
};

const TEMPO = 'Lower with control, then come up as fast as you can.';
const LEVER = 'Pull your shoulder blades down and keep your arms straight.';
export const CUES = {
  'Parallel bar support hold': ['Lock your elbows and push your shoulders down, away from your ears.', 'Keep your body straight or slightly hollow.', 'Breathe. Stop when your shoulders start to rise.'],
  'Negative dip': ['Jump or step up to a locked-out top position.', 'Take about 5 seconds to lower.', 'Step back up rather than pressing.'],
  'Parallel bar dip': ['Keep your body straight or slightly hollow, with no bend at the hips.', 'Lock your arms out at the top and push your shoulders down.', TEMPO],
  'Weighted dip': ['Same form as a normal dip: straight body, no bend at the hips.', 'Lock out at the top and push your shoulders down.', 'Add weight in small jumps.'],
  'Ring dip': ['Keep the rings close to your sides.', 'Lock out at the top before the next rep.', TEMPO],
  'Weighted ring dip': ['Hang the weight from a belt and let it settle before you start.', 'Keep the rings close to your sides and lock out at the top.', 'Add weight in small jumps.'],
  'Rings turned out dip': ['Turn your palms forward at the top of every rep.', 'Keep your elbows locked while the rings are turned out.', TEMPO],
  'Vertical push-up': ['Stand and push from a wall, body in one line.', 'Keep your elbows close to your sides.', TEMPO],
  'Incline push-up': ['Hands on a bench or bar. The lower it is, the harder it gets.', 'Keep head, hips and heels in one line.', TEMPO],
  'Full push-up': ['Keep head, hips and heels in one line.', 'Elbows close to your sides, chest to the floor.', TEMPO],
  'Weighted push-up': ['Set the weight high on your back, or wear a vest.', 'Keep head, hips and heels in one line.', 'Add weight in small jumps.'],
  'Diamond push-up': ['Hands together under your chest.', 'Keep your elbows close and your body straight.', TEMPO],
  'Pseudo planche push-up': ['Hands by your waist, fingers turned out.', 'Lean forward and stay leaning for the whole rep.', 'Keep your body straight and your shoulder blades apart at the top.'],
  'Pull-up': ['Start from a full hang with straight arms.', 'Pull your shoulder blades down first, then your elbows.', 'Chin over the bar, no swinging. ' + TEMPO],
  'Max pull-ups': ['Every rep starts from straight arms and ends with your chin over the bar.', 'On most days, stop when you could not do another clean rep.', 'On pull days, go until a rep fails.'],
  'Front lever': [LEVER, 'Hips level with your shoulders, body horizontal.', 'Getting in from an inverted hang is easiest.'],
  'Tuck front lever': ['Tuck your knees tightly to your chest and pull down on the bar.', 'Hips level with your shoulders.', 'Getting in from an inverted hang is easiest.'],
  'Advanced tuck front lever': ['Flatten your back until it is straight.', 'Open your hips until thighs and torso make a right angle.', LEVER],
  'Straddle front lever': ['From the advanced tuck, extend your legs out to the sides.', 'Keep your hips level with your shoulders.', LEVER],
  'Full front lever': ['From the straddle, bring your legs together.', 'Keep one straight line from shoulders to toes.', LEVER],
  'Chest pull or active arch hang': ['From a dead hang, pull your shoulders down and back.', 'Let your chest face up. Your back may arch.', 'It is about using the right muscles, not height.'],
  'Ice cream maker': ['Hold a front lever variation you own.', 'Pull into the top of a pull-up.', 'Lower back into the lever.'],
  'Front pull': ['From a dead hang, pull into a front lever variation.', 'Keep your arms straight.', 'Lower back to a dead hang.'],
  'Mechanical advantage front lever pull': ['Pull from a dead hang to an inverted hang in an easier variation.', 'Lower slowly in a harder one.', 'Keep your arms straight throughout.'],
  'Front lever row': ['Hold a front lever variation.', 'Pull until your torso touches the bar.', 'Keep your hips level as you lower.'],
  'Front lever negative': ['Start in an inverted hang.', 'Lower to a dead hang at an even pace, about 5 to 10 seconds.', 'Pick the variation you can keep straight.'],
  'Back lever': ['Lower from an inverted hang with straight arms.', 'Keep your body horizontal and your glutes tight.', 'Stop at once if your elbows or biceps hurt.'],
  'Row': ['Keep your body in one straight line.', 'Pull the bar to your chest and squeeze your shoulder blades.', TEMPO],
  'Dead hang': ['Hang with straight arms and a full grip.', 'Keep your legs still and breathe.', 'Step down before your grip gives out.'],
  'Inverted hang': ['Hang upside down with straight arms.', 'Point your toes up, body in one line.', 'Learn it low, over something soft.'],
  'Skin the cat': ['Tuck, then rotate slowly backward between your arms.', 'Go only as far as your shoulders are comfortable.', 'Reverse the same way, arms straight.'],
  'Face pull': ['Set the band or cable at face height.', 'Pull toward your face, elbows high.', 'Finish with your hands beside your ears.'],
  'Deep step-up': ['Whole foot on a box high enough to put your knee well above your hip.', 'Drive through the top leg. Do not push off the floor.', 'Lower slowly, finish one side, then switch.'],
  'Squat': ['Feet about shoulder width, whole foot down.', 'Sit as deep as you can with a flat back.', TEMPO],
  'Split squat': ['Take a long stance and keep your front foot flat.', 'Drop your back knee toward the floor.', 'Finish one side, then switch.'],
  'Bulgarian split squat': ['Back foot up on a bench, front foot flat.', 'Drop straight down until your back knee is near the floor.', 'Finish one side, then switch.'],
  'Romanian deadlift': ['Soft knees. Push your hips straight back.', 'Keep your back flat and feel your hamstrings stretch.', 'Stand up by driving your hips forward.'],
  'Plyometrics': ['Jump squats, box jumps or broad jumps all work.', 'Land softly with your knees over your toes.', 'Stop when your jumps get lower.'],
  'L-sit / V-sit': ['Lock your elbows and push your shoulders down.', 'Lift from your hips and keep your chest up.', 'Stop when your legs drop.'],
  'Weighted plank': ['Elbows under your shoulders, body in one line.', 'Tuck your hips and squeeze your glutes.', 'Once every set reaches 1 minute, add a little weight.'],
  'Plank': ['Elbows under your shoulders, body in one line.', 'Tuck your hips and squeeze your glutes.', 'Stop when your hips sag.'],
  'Compression': ['Sit tall with your legs straight.', 'Pull your chest and thighs toward each other.', 'Hold and breathe. No bouncing.'],
  'Support hold': ['Lock your elbows and push your shoulders down.', 'Keep your body still and slightly hollow.', 'On rings, keep them close to your sides.'],
};
export const GENERIC = ['Use a full range of motion with good form.', TEMPO, 'Stop the set when your form breaks.'];
