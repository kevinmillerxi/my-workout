// Keep these keys stable. Workout logs and drafts refer to exercises by key.
export const EXERCISES = {
  "easy-walk": {
    name: "Treadmill Warm-up",
    instructions: [
      "Start at a slow speed and settle into an easy, upright stride.",
      "Before principal lifts, rehearse the movement with lighter warm-up sets as needed. Check off only working sets on the lifting screens.",
    ],
    tip: "Use the safety clip if the treadmill has one. Slow the belt before stepping off.",
  },
  "brisk-walk": {
    name: "Brisk Treadmill Walking",
    instructions: [
      "Ease into a pace that makes you breathe a little harder while still able to talk.",
      "Keep your stride comfortable and slow down for the last minute.",
    ],
    tip: "Stay upright. Choose a slower pace if you need to grip the rails continuously.",
  },
  "incline-walk": {
    name: "Gentle Incline Walking",
    instructions: [
      "Begin at an easy pace on a flat belt, then add a slight incline if it feels comfortable.",
      "Return to level or skip this step if your stride or balance changes.",
    ],
    tip: "Lower the speed before raising the incline. Keep steps short and steady.",
  },
  "leg-press": {
    name: "Leg Press",
    weight: true,
    art: {
      alt: "Side view of a seated leg press. Start with the knees comfortably bent and back supported. Finish with the platform farther away and knees still slightly bent.",
    },
    instructions: [
      "Sit with your back and pelvis against the pad. Place your feet about hip-width apart on the platform.",
      "Press through both feet until your legs are nearly straight. Bend your knees slowly to return.",
    ],
    tip: "Stop the descent before your pelvis rolls or your lower back rounds. Keep your knees tracking in line with your toes.",
  },
  "hamstring-curl": {
    name: "Seated Hamstring Curl",
    weight: true,
    art: {
      alt: "On the seated curl machine, the lower leg starts nearly straight and then bends down and back at the knee while the thigh stays on the seat.",
    },
    instructions: [
      "Line up your knees with the machine pivot. Set the moving pad just above the backs of your ankles.",
      "Keep your thighs on the seat and pull the pad down and back. Return slowly.",
    ],
    tip: "Keep your hips on the seat and your back against the pad. Use a comfortable range.",
  },
  "step-up": {
    name: "Supported Low Step-up",
    art: {
      alt: "With one hand on a fixed rail, the woman plants her whole lead foot on a low step, then rises and brings both feet onto it.",
    },
    instructions: [
      "Stand by a fixed rail or other stable support. Put your whole lead foot on a low, sturdy step.",
      "Press through the lead foot to rise, bring the other foot up, then step down slowly. Repeat on the other leg.",
    ],
    tip: "Choose a step low enough that you can stay upright and keep the lead knee in line with your toes.",
  },
  "calf-raise": {
    name: "Standing Calf Raise",
    art: {
      alt: "With both hands supported and legs upright, both heels lift from flat ground while the balls of the feet stay planted.",
    },
    instructions: [
      "Stand tall on flat ground with your feet about hip-width apart. Hold a fixed support.",
      "Lift both heels slowly and lower them with control.",
    ],
    tip: "Keep the pressure even across the balls of your feet. Avoid bouncing.",
  },
  "hip-abduction": {
    name: "Supported Standing Hip Abduction",
    art: {
      alt: "Front view at a fixed support. One leg lifts a small distance to the side while the pelvis stays level and toes point forward.",
    },
    instructions: [
      "Stand tall and hold a fixed support. Shift your weight onto one leg with the knee soft.",
      "Move the other leg a short distance out to the side, toes ahead. Return slowly and switch sides.",
    ],
    tip: "Keep your hips level and your torso upright. A small range is enough.",
  },
  "single-leg-balance": {
    name: "Supported Single-leg Balance",
    art: {
      alt: "The woman holds a fixed support, shifts onto one leg, and raises the other foot just off the floor without tilting her hips.",
      finish: "Hold",
    },
    instructions: [
      "Stand beside a fixed rail or countertop and keep a hand on it.",
      "Look ahead, shift onto one foot, and lift the other foot just clear of the floor. Lower it and switch sides.",
    ],
    tip: "Use as much hand support as you need. Put your foot down as soon as you feel unsteady.",
  },
  "heel-to-toe": {
    name: "Heel-to-toe Walking",
    art: {
      alt: "The woman walks alongside a fixed rail. At each small step the heel of the front foot lands just ahead of the toes of the other foot.",
      finish: "Next step",
    },
    instructions: [
      "Stand next to a fixed rail or countertop. Keep your gaze ahead and take small steps.",
      "Place each heel just in front of the toes of the other foot. Turn with several small steps at the end of each pass.",
    ],
    tip: "Hold the support as needed. Leave a small space between your feet if a tight line feels unsteady.",
  },
  "stretching": {
    name: "Gentle Stretching",
    instructions: [
      "With your hands on a wall, place one foot behind the other and keep the back heel down for an easy calf stretch.",
      "Swap sides. Then stand tall with your arms by your sides and gently draw your shoulders back.",
    ],
    tip: "Breathe normally and stay in a comfortable range. Avoid deep forward bends, twisting, and bouncing.",
  },
  "chest-press": {
    name: "Seated Chest Press",
    weight: true,
    art: {
      alt: "Seated against the chest press back pad, the woman starts with handles at chest height and elbows bent, then pushes forward with elbows kept soft.",
    },
    instructions: [
      "Adjust the seat so the handles are near mid-chest. Set your feet flat and your back against the pad.",
      "Press the handles forward until your elbows are nearly straight. Return slowly.",
    ],
    tip: "Keep your wrists in line with your forearms and your shoulders relaxed. Breathe out as you press.",
  },
  "cable-row": {
    name: "Seated Cable Row",
    weight: true,
    art: {
      alt: "The spine stays upright and knees stay soft as the cable handle moves from the starting reach to the lower ribs.",
    },
    instructions: [
      "Sit upright with feet supported and knees slightly bent. Hold the handle with your arms reaching forward.",
      "Pull the handle toward your lower ribs, elbows close to your sides. Let your arms reach forward again slowly.",
    ],
    tip: "Keep your trunk still. Avoid rounding forward or leaning back to move the weight.",
  },
  "lat-pulldown": {
    name: "Lat Pulldown",
    weight: true,
    art: {
      alt: "Front view of the woman holding the bar overhead, then drawing it down in front of her to her upper chest, elbows below the bar.",
    },
    instructions: [
      "Sit tall with your thighs under the pad. Hold the bar a little wider than shoulder-width.",
      "Draw your elbows down and bring the bar toward the top of your chest. Return it upward with control.",
    ],
    tip: "Keep the bar in front of your head. Avoid pulling it behind your neck or leaning back to finish.",
  },
  "biceps-curl": {
    name: "Dumbbell Biceps Curl",
    weight: true,
    art: {
      alt: "Two dumbbells start at the sides. The elbows stay beside the torso as the forearms rise toward the front of the shoulders.",
    },
    instructions: [
      "Stand tall with soft knees and a light dumbbell in each hand, palms facing forward.",
      "Bend at the elbows to raise the weights toward your shoulders. Lower them slowly.",
    ],
    tip: "Keep your elbows close to your sides and avoid rocking your torso. Log the weight per dumbbell.",
  },
  "triceps-pushdown": {
    name: "Cable Triceps Pushdown",
    weight: true,
    art: {
      alt: "Side view facing a high cable. The elbows stay beside the ribs as the woman presses the handle downward from waist to thigh level.",
    },
    instructions: [
      "Face a high pulley and hold the handle with your elbows close to your sides and bent.",
      "Press the handle toward your thighs by straightening your elbows. Bend your elbows slowly to return.",
    ],
    tip: "Keep your upper arms and trunk still. Choose a load that lets you stay upright.",
  },
  "pallof-press": {
    name: "Standing Pallof Press",
    weight: true,
    art: {
      alt: "At a three-quarter angle, the woman stands sideways to a cable and presses both hands out from her chest while her shoulders and hips stay facing forward.",
    },
    instructions: [
      "Stand sideways to a chest-height cable or securely anchored band. Hold the handle with both hands at your chest.",
      "Press straight ahead, pause briefly, and return. Turn your whole body to repeat on the other side.",
    ],
    tip: "Keep your hips and shoulders facing forward. Reduce resistance if the cable pulls you into a twist.",
  },
  "sit-to-stand": {
    name: "Sit-to-stand from a Bench",
    art: {
      alt: "Feet stay planted as the woman rises from sitting on a stable bench to standing tall with a neutral spine.",
    },
    instructions: [
      "Sit near the front of a sturdy bench with feet flat and about hip-width apart.",
      "Hinge slightly from your hips and push through both feet to stand. Move your hips back and lower under control.",
    ],
    tip: "Keep your spine neutral throughout. Use a higher seat or stable hand support if needed.",
  },
  "band-pull-apart": {
    name: "Resistance-band Pull-apart",
    art: {
      alt: "Front view of hands holding a band forward at chest height, then spreading apart as the shoulders stay down.",
    },
    instructions: [
      "Hold a light band in front of your chest with both hands. Keep your elbows slightly bent.",
      "Draw your hands apart in a comfortable range and return slowly.",
    ],
    tip: "Keep your shoulders relaxed and your ribs over your pelvis. Avoid arching your back.",
  },
  "shoulder-mobility": {
    name: "Gentle Shoulder Mobility",
    art: {
      alt: "Side view showing a relaxed arm at the woman's side, then raised forward to a comfortable height with the thumb up.",
    },
    instructions: [
      "Stand or sit tall. Lift one arm forward with your thumb up as far as it comfortably goes, up to shoulder height.",
      "Lower slowly and switch arms. Add small, easy shoulder rolls if comfortable.",
    ],
    tip: "Stay in a pain-free range and keep your rib cage steady. Skip any motion restricted by your clinician.",
  },
  "supported-balance": {
    name: "Supported Balance Exercises",
    illustration: "single-leg-balance",
    instructions: [
      "At a sturdy counter, gently shift your weight from one foot to the other.",
      "If steady, try a staggered stance or short supported single-leg holds on each side. Take breaks as needed.",
    ],
    tip: "Keep a hand on the counter and work on a firm, level surface. Keep both feet down if you feel unsteady.",
  },
  "incline-chest-press": {
    name: "Incline Machine Chest Press",
    weight: true,
    art: {
      alt: "Side view on an inclined chest press seat. With feet flat and head and back supported, she starts with bent elbows and presses the handles up and forward until the elbows are soft.",
    },
    instructions: [
      "Set the seat so the handles start near the upper chest. Keep both feet flat and your head and back supported.",
      "Press up and forward until the elbows are nearly straight. Lower with control to a comfortable depth.",
    ],
    tip: "Keep your ribs over your pelvis and your wrists aligned. Avoid arching off the pad or letting the handles pull the elbows far behind you.",
  },
  "lateral-raise": {
    name: "Dumbbell Lateral Raise",
    weight: true,
    art: {
      alt: "Front view with a light dumbbell in each hand. Both arms rise out and a little forward with soft elbows, stopping below shoulder height.",
    },
    instructions: [
      "Stand tall with a light dumbbell in each hand and your elbows soft.",
      "Lift out and slightly forward, thumbs level or slightly up. Stop at or below shoulder height, then lower slowly.",
    ],
    tip: "Keep shoulders relaxed and avoid swinging or leaning. Log the weight per dumbbell.",
  },
  "wall-slides": {
    name: "Wall Slides",
    art: {
      alt: "Facing a wall with feet steady, she starts with her forearms low on the wall and slides them up a short comfortable distance without arching her back.",
    },
    instructions: [
      "Face a wall and rest your forearms against it at a comfortable height. Stand close enough to keep your ribs over your pelvis.",
      "Slide both forearms gently upward within a comfortable range, then lower slowly.",
    ],
    tip: "Keep your shoulders relaxed and your lower back steady. Use a shorter slide if the ribs flare or the shoulders feel pinched.",
  },
  "tandem-stance": {
    name: "Supported Tandem Stance",
    art: {
      alt: "Beside a fixed rail, she moves from a staggered stance toward heel-to-toe alignment while still holding the rail.",
      finish: "Hold",
    },
    instructions: [
      "Hold a fixed rail or sturdy counter and stand with one foot a little ahead of the other.",
      "If steady, bring the front heel close to the back toes. Hold while looking ahead, then switch the lead foot.",
    ],
    tip: "Keep a firm hand on the support. Use a wider stance if a heel-to-toe position feels unsteady.",
  },
  "spinal-extensor-activation": {
    name: "Standing Spinal Extensor Activation",
    requiresReview: true,
    art: {
      alt: "In a side view against a wall, her upper back gently presses back into the wall while her neutral spine and head position stay steady.",
      finish: "Gentle hold",
    },
    instructions: [
      "Use the setup your physiotherapist has reviewed. Stand with your upper back against a wall and your feet slightly away from it.",
      "Gently press your upper back into the wall while staying tall and breathing. Release between repetitions.",
    ],
    tip: "This is a small, unloaded posture exercise. Keep the spine neutral and avoid forcing your head back or arching the lower back.",
  },
  "hip-shoulder-mobility": {
    name: "Gentle Hip and Shoulder Mobility",
    extraArt: "shoulder-mobility",
    art: {
      alt: "With a hand on a fixed rail, she starts standing tall and then gently lifts one knee a short distance, with her pelvis level and supporting leg steady.",
    },
    instructions: [
      "Hold a fixed support. Slowly lift one knee a short distance, lower it, and alternate sides.",
      "Stand or sit tall. Alternate easy, thumb-up forward arm raises to a comfortable height, up to shoulder level.",
    ],
    tip: "Keep the pelvis level, the spine neutral, and both motions pain-free. Avoid leaning or forcing the range.",
  },
};

// Each step has a key above, a number of checkboxes, and the prescription shown
// beside those checkboxes. Single timed movements use one completion checkbox.
const step = (exercise, sets, target) => ({ exercise, sets, target });
const warmup = step("easy-walk", 1, "5–10 min");

export const LEGACY_WORKOUTS = [
  {
    id: "monday", weekday: 1, day: "Monday", name: "Lower Body",
    icon: "dumbbell", tone: "blue", warmup,
    exercises: [
      step("leg-press", 2, "10–12 reps"),
      step("hamstring-curl", 2, "12 reps"),
      step("step-up", 2, "8 reps per leg"),
      step("calf-raise", 2, "12 reps"),
      step("hip-abduction", 2, "12 reps per side"),
      step("single-leg-balance", 3, "20 sec per leg"),
    ],
  },
  {
    id: "tuesday", weekday: 2, day: "Tuesday", name: "Cardio and Balance",
    icon: "pulse", tone: "mint",
    exercises: [
      step("brisk-walk", 1, "25–30 min"),
      step("incline-walk", 1, "5–10 min if comfortable"),
      step("heel-to-toe", 3, "1 pass per set"),
      step("single-leg-balance", 3, "20 sec per leg"),
      step("stretching", 1, "5 min"),
    ],
  },
  {
    id: "wednesday", weekday: 3, day: "Wednesday", name: "Upper Body",
    icon: "dumbbell", tone: "lilac", warmup,
    exercises: [
      step("chest-press", 2, "10–12 reps"),
      step("cable-row", 2, "10–12 reps"),
      step("lat-pulldown", 2, "10 reps"),
      step("biceps-curl", 2, "12 reps"),
      step("triceps-pushdown", 2, "12 reps"),
      step("pallof-press", 2, "10 reps per side"),
    ],
  },
  {
    id: "thursday", weekday: 4, day: "Thursday", name: "Cardio and Mobility",
    icon: "wind", tone: "peach",
    exercises: [
      step("brisk-walk", 1, "20–30 min"),
      step("sit-to-stand", 2, "10 reps"),
      step("band-pull-apart", 2, "12 reps"),
      step("shoulder-mobility", 1, "5 min"),
      step("supported-balance", 1, "10 min"),
    ],
  },
  {
    id: "friday", weekday: 5, day: "Friday", name: "Full Body",
    icon: "layers", tone: "sky", warmup,
    exercises: [
      step("leg-press", 2, "10 reps"),
      step("chest-press", 2, "10 reps"),
      step("cable-row", 2, "10 reps"),
      step("step-up", 2, "8 reps per leg"),
      step("calf-raise", 2, "12 reps"),
      step("pallof-press", 2, "10 reps per side"),
    ],
  },
];

// Each strength movement has one primary group for completed working-set totals.
// Secondary groups are shown separately. Heavy is available only on marked machines.
export const STRENGTH = {
  "leg-press": { direct: "quadriceps", indirect: ["glutes"], heavy: true },
  "chest-press": { direct: "chest", indirect: ["shoulders", "triceps"], heavy: true },
  "cable-row": { direct: "back", indirect: ["biceps", "shoulders"], heavy: true },
  "hamstring-curl": { direct: "hamstrings", indirect: [], lightSets: 2 },
  "calf-raise": { direct: "calves", indirect: [], lightSets: 2 },
  "step-up": { direct: "quadriceps", indirect: ["glutes", "calves"], lightSets: 2, lightReps: [8, 10] },
  "lat-pulldown": { direct: "back", indirect: ["biceps"], heavy: true },
  "incline-chest-press": { direct: "chest", indirect: ["shoulders", "triceps"], heavy: true },
  "hip-abduction": { direct: "hip-abductors", indirect: [], lightSets: 2, lightReps: [10, 15] },
  "biceps-curl": { direct: "biceps", indirect: [], lightSets: 2 },
  "triceps-pushdown": { direct: "triceps", indirect: [], lightSets: 2 },
  "sit-to-stand": { direct: "quadriceps", indirect: ["glutes"], lightSets: 2, lightReps: [10, 10] },
  "band-pull-apart": { direct: "shoulders", indirect: ["back"], lightSets: 2 },
  "lateral-raise": { direct: "shoulders", indirect: [], lightSets: 2, lightReps: [10, 15] },
};

export const MUSCLES = {
  quadriceps: "Quadriceps", chest: "Chest", back: "Back", hamstrings: "Hamstrings",
  glutes: "Glutes", shoulders: "Shoulders", calves: "Calves", biceps: "Biceps",
  triceps: "Triceps", "hip-abductors": "Hip abductors",
};

export const PACE_CONTROLLED = ["brisk-walk"];

const resistance = (exercise, sets, repMin, repMax = repMin, per = "") => ({
  exercise, sets, repMin, repMax, per,
});

const FULL_BODY_WORKOUTS = [
  {
    id: "monday", weekday: 1, day: "Monday", name: "Full Body A",
    icon: "dumbbell", tone: "blue", warmup,
    exercises: [
      resistance("leg-press", 4, 8, 12),
      resistance("chest-press", 3, 8, 12),
      resistance("cable-row", 4, 8, 12),
      resistance("hamstring-curl", 3, 10, 12),
      resistance("calf-raise", 3, 12, 15),
      resistance("pallof-press", 2, 10, 10, " per side"),
      step("single-leg-balance", 3, "20–30 sec per side"),
    ],
  },
  {
    id: "tuesday", weekday: 2, day: "Tuesday", name: "Cardio and Balance",
    icon: "pulse", tone: "mint",
    exercises: [
      step("brisk-walk", 1, "25–35 min"),
      step("incline-walk", 1, "5–10 min if comfortable"),
      step("heel-to-toe", 3, "1 pass per set"),
      step("single-leg-balance", 3, "20–30 sec per side"),
      step("hip-shoulder-mobility", 1, "5 min"),
    ],
  },
  {
    id: "wednesday", weekday: 3, day: "Wednesday", name: "Full Body B",
    icon: "dumbbell", tone: "lilac", warmup,
    exercises: [
      resistance("step-up", 3, 8, 12, " per leg"),
      resistance("lat-pulldown", 4, 8, 12),
      resistance("incline-chest-press", 3, 8, 12),
      resistance("hamstring-curl", 3, 10, 12),
      resistance("hip-abduction", 3, 10, 15, " per side"),
      resistance("biceps-curl", 3, 10, 12),
      resistance("triceps-pushdown", 3, 10, 12),
    ],
  },
  {
    id: "thursday", weekday: 4, day: "Thursday", name: "Cardio, Balance, and Posture",
    icon: "wind", tone: "peach",
    exercises: [
      step("brisk-walk", 1, "25–35 min"),
      resistance("sit-to-stand", 2, 10),
      resistance("band-pull-apart", 3, 12, 15),
      resistance("wall-slides", 2, 10),
      step("tandem-stance", 3, "30 sec per set"),
      step("hip-shoulder-mobility", 1, "5 min"),
      resistance("spinal-extensor-activation", 2, 10),
    ],
  },
  {
    id: "friday", weekday: 5, day: "Friday", name: "Full Body C",
    icon: "layers", tone: "sky", warmup,
    exercises: [
      resistance("leg-press", 4, 8, 12),
      resistance("chest-press", 4, 8, 12),
      resistance("cable-row", 4, 8, 12),
      resistance("hamstring-curl", 3, 10, 12),
      resistance("calf-raise", 3, 12, 15),
      resistance("lateral-raise", 3, 10, 15),
      resistance("pallof-press", 2, 10, 10, " per side"),
    ],
  },
];

export const CURRENT_PROGRAM = "resistance-cardio";
const cardio = (target) => step("brisk-walk", 1, target);

export const WORKOUTS = [
  {
    id: "monday", weekday: 1, day: "Monday", name: "Lower Body A",
    icon: "dumbbell", tone: "blue",
    exercises: [
      resistance("leg-press", 4, 8, 12),
      resistance("hamstring-curl", 3, 10, 12),
      resistance("calf-raise", 3, 12, 15),
      resistance("pallof-press", 2, 10, 10, " per side"),
      step("single-leg-balance", 3, "20–30 sec per side"),
      cardio("15–20 min"),
    ],
  },
  {
    id: "tuesday", weekday: 2, day: "Tuesday", name: "Upper Body A",
    icon: "dumbbell", tone: "mint",
    exercises: [
      resistance("chest-press", 4, 8, 12),
      resistance("cable-row", 4, 8, 12),
      resistance("biceps-curl", 3, 10, 12),
      resistance("lateral-raise", 3, 10, 15),
      resistance("band-pull-apart", 3, 12, 15),
      step("heel-to-toe", 3, "1 pass per set"),
      step("hip-shoulder-mobility", 1, "5 min"),
      cardio("25–35 min"),
      step("incline-walk", 1, "5–10 min if comfortable"),
    ],
  },
  {
    id: "wednesday", weekday: 3, day: "Wednesday", name: "Lower Body B",
    icon: "dumbbell", tone: "lilac",
    exercises: [
      resistance("hamstring-curl", 3, 10, 12),
      resistance("step-up", 3, 8, 12, " per leg"),
      resistance("hip-abduction", 3, 10, 15, " per side"),
      resistance("sit-to-stand", 2, 10),
      resistance("wall-slides", 2, 10),
      cardio("15–20 min"),
    ],
  },
  {
    id: "thursday", weekday: 4, day: "Thursday", name: "Upper Body B",
    icon: "dumbbell", tone: "peach",
    exercises: [
      resistance("lat-pulldown", 4, 8, 12),
      resistance("incline-chest-press", 3, 8, 12),
      resistance("cable-row", 4, 8, 12),
      resistance("chest-press", 3, 8, 12),
      resistance("triceps-pushdown", 3, 10, 12),
      step("tandem-stance", 3, "30 sec per set"),
      step("hip-shoulder-mobility", 1, "5 min"),
      resistance("spinal-extensor-activation", 2, 10),
      cardio("25–35 min"),
    ],
  },
  {
    id: "friday", weekday: 5, day: "Friday", name: "Lower Body C",
    icon: "layers", tone: "sky",
    exercises: [
      resistance("leg-press", 4, 8, 12),
      resistance("hamstring-curl", 3, 10, 12),
      resistance("calf-raise", 3, 12, 15),
      resistance("pallof-press", 2, 10, 10, " per side"),
      step("single-leg-balance", 3, "20–30 sec per side"),
      cardio("15–20 min"),
    ],
  },
];

export const WORKOUT_PROGRAMS = {
  [CURRENT_PROGRAM]: WORKOUTS,
  "full-body": FULL_BODY_WORKOUTS,
  legacy: LEGACY_WORKOUTS,
};

// The list pairs related patterns. A substitute retains its own target and safety cues.
export const SUBSTITUTIONS = {
  "leg-press": ["step-up", "sit-to-stand"],
  "step-up": ["leg-press", "sit-to-stand"],
  "sit-to-stand": ["step-up"],
  "chest-press": ["incline-chest-press"],
  "incline-chest-press": ["chest-press"],
  "cable-row": ["lat-pulldown", "band-pull-apart"],
  "lat-pulldown": ["cable-row", "band-pull-apart"],
  "band-pull-apart": ["wall-slides", "cable-row"],
  "pallof-press": ["band-pull-apart", "wall-slides"],
  "lateral-raise": ["wall-slides"],
  "wall-slides": ["shoulder-mobility"],
  "spinal-extensor-activation": ["wall-slides"],
  "brisk-walk": ["incline-walk"],
  "incline-walk": ["brisk-walk"],
  "heel-to-toe": ["tandem-stance", "supported-balance"],
  "single-leg-balance": ["tandem-stance", "supported-balance"],
  "tandem-stance": ["supported-balance", "single-leg-balance"],
  "supported-balance": ["tandem-stance", "single-leg-balance"],
  "hip-shoulder-mobility": ["shoulder-mobility"],
  "shoulder-mobility": ["hip-shoulder-mobility"],
};
