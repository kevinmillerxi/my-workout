# My Workout

My Workout is a five-day strength, cardio, balance, and mobility tracker that runs in the browser and installs on the iPhone Home Screen. It uses HTML, CSS, and JavaScript. Workout history, notes, weights, preferences, and unfinished sessions are stored in the app’s local browser storage.

## Use the app

Choose any weekday from **Workouts**, set an easy or brisk walking pace, and tap an intensity to begin. Moderate is the initial resistance setting. Warm up with easy movement and lighter practice sets before the first lift. Each workout starts with resistance work and ends with treadmill walking. **Workout settings** can change the intensity or pace mid-session. Swipe left for the next exercise, swipe right for the previous one, or use the buttons. Check off the working sets you do, log reps and difficulty if useful, and select **Finish workout** at the last exercise. You can finish with sets unchecked.

The app displays suggested rest between sets. The default guidance is 60–90 seconds for Light, 90–120 for Moderate, and 120–180 for Heavy. Heavy requires an explicit approval confirmation, applies only to eligible principal movements, and uses the same default set counts as Moderate.

Use **Customize exercise** or **Exercise settings** to save sets, rep ranges, a preferred weight, rest time, an intensity override, or a replacement. Preferred resistance loads apply at the intensity you choose. The exercise you actually perform determines its prescription and muscle-group counts. A disabled exercise is skipped. **Restore defaults** resets the prescription and substitution. **Start with one fewer working set** reduces the working sets for resistance exercises while leaving timed and balance doses intact.

The week runs from Monday through Sunday in the device’s local time. Finishing a workout counts that workout once per week on the weekly cards. The workout log keeps every individual session with its recorded target, set checks, reps, weight, and feedback. The strength chart shows up to 12 logged weights per exercise, scaled to the unit in the latest entry. The weekly working-set table assigns each completed resistance set one direct muscle group and reports assistance separately in the Indirect column. It excludes warm-ups, cardio, balance, mobility, and core stability from working-set totals.

If an exercise is rated **Too easy** in two consecutive logged sessions on different days, the app can suggest a small load increase. Both entries must use the same load, unit, and prescription as the current plan, log every set at the upper end of the rep range, and confirm controlled form with enough reps in reserve. The suggestion uses the saved smallest equipment increment when it is at most 10% of the last weight. It recommends holding the load if that increment is larger. **Just right** suggests maintaining the load at a comparable prescription. **Too difficult** suggests reducing load or volume. A pain or unusual-symptom report suppresses progression suggestions. The app leaves the actual load, repetitions, and sets up to you.

Use **Progress → Workout backup** to export or merge a JSON backup. The app reads version 1 and version 2 backups, merges completed sessions by ID, and keeps the newer unfinished session for each workout day. Imports require fresh confirmation for Heavy and review-gated exercises on the receiving device. Keep backup files private. Safari and the installed app can have separate storage, so use export and import when moving between them.

Saved history, weight preferences, and unfinished workouts carry forward when the app updates. Older unfinished workouts can finish on their original schedules. Update from the existing app when prompted, or close all its windows and reopen it while online.

## Review the program before use

Ask a physiotherapist experienced in osteoporosis to review the program and illustrations. Have your care team consider bone-density results, fracture history, postoperative restrictions, and calcium stability. General clearance for exercise and clearance for heavier resistance training are separate decisions. Follow your care team’s individualized advice.

The original exercise diagrams use paired poses and arrows. The existing 16 diagrams and the six additions are flagged in the app for physiotherapist review. The additions cover incline machine chest press, dumbbell lateral raise, wall slides, supported tandem stance, standing spinal extensor activation, and supported hip mobility. The combined mobility exercise also shows the existing shoulder mobility illustration.

The app’s **Exercise safety** screen links to guidance from [Mayo Clinic](https://www.mayoclinic.org/diseases-conditions/osteoporosis/in-depth/osteoporosis/art-20044989) and the [Royal Osteoporosis Society](https://theros.org.uk/information-and-support/exercise/exercise-for-bones/).

## Research and program decisions

- The 2026 American College of Sports Medicine position stand updates its 2009 guidance for healthy adults. It found that higher weekly volume, including 10 or more sets, enhanced hypertrophy and that training to failure was unnecessary. It also reports insufficient evidence for an exact reps-in-reserve target. The app uses RIR and rest ranges as practical starting cues and 10–12 sets as a goal to build toward as tolerated. [ACSM position stand, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/)
- Osteoporosis Canada’s 2023 guideline recommends balance and functional training at least twice weekly and suggests progressive resistance training at least twice weekly. The program keeps both on the schedule. Initial load, range of motion, and progression should reflect fracture risk and individual tolerance. [Morin et al., CMAJ, 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10610956/)
- Watson and colleagues’ LIFTMOR trial found improvements in bone density and function after eight months of closely supervised high-intensity resistance and impact training in screened postmenopausal women with low bone mass. The app limits Heavy to controlled movements and requires individual approval for loading and supervision. [LIFTMOR randomized trial, 2018](https://pubmed.ncbi.nlm.nih.gov/28975661/)
- Too Fit To Fracture recommends resistance and balance together, with progressively challenging supported balance practice and individualized spine-sparing technique. The listed workouts provide scheduled balance practice. A physiotherapist can help fit additional short bouts into other days if appropriate. [Exercise recommendations, 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC5112023/) · [Clinical consensus, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC5101068/)

Lower-body work is scheduled Monday, Wednesday, and Friday. Upper-body work is scheduled Tuesday and Thursday so the main muscle groups have recovery time between sessions. Walking is scheduled for 15–20 minutes on lower-body days and 25–35 minutes on upper-body days, with an optional short incline on Tuesday. Saturday is optional recreation and Sunday is for recovery.

The default Moderate week provides 11 direct sets for quadriceps plus two sit-to-stand sets, 10 sets for chest, 12 for back, and 9 for hamstrings. Glutes, shoulders, biceps, and triceps also assist in compound movements. These figures describe the schedule, with completed sets and substitutions determining the actual weekly totals.

Sit-to-stands and Pallof presses start at two sets, the low end of their proposed 2–3 set ranges. A third set is optional. Balance, mobility, spinal extensor activation, and Pallof presses keep their specific targets. Light step-ups stay at 8–10 per leg to limit fatigue while working on a platform. Heavy uses 5–8 reps only on eligible principal exercises after approval. Spinal extensor activation requires individual review of its neutral-spine setup. Use an easy cardio pace or skip the incline whenever a more demanding pace or grade affects balance or comfort.

## Edit the workout plan

Open [program.js](./program.js). A workout has an optional warm-up and a list of exercises. Edit the default Moderate sets and rep range in a line like this one:

```js
resistance("leg-press", 4, 8, 12),
```

The arguments are the exercise key, sets, lower rep target, and upper rep target. An optional final label gives the unit, such as `" per leg"`. A timed activity with one checkbox uses `step("brisk-walk", 1, "25–35 min")`. Keep each exercise key unique within a workout and keep existing workout IDs and exercise keys stable so drafts, previous weights, and charts remain linked. The earlier plans in `WORKOUT_PROGRAMS` support workouts started on prior releases.

Edit instructions and form tips in `EXERCISES`. The `STRENGTH` map defines muscle groups, Light exceptions, and Heavy eligibility. [training.js](./training.js) defines the intensity and progression logic. Set `weight: true` for exercises that log a weight. If you add an illustration, save a WebP under `assets/exercises/`, add its description to the exercise’s `art` object, and add the key to `ILLUSTRATIONS` in [sw.js](./sw.js). Republish after editing. Bump `CACHE_VERSION` in `sw.js` when serving directly or publishing from a branch. The GitHub Actions workflow uses the commit SHA automatically.

## Run locally

```sh
python3 -m http.server 3000
```

From the machine running the server, open `http://localhost:3000/`. Service workers work on localhost and on HTTPS. Wait for the first online load to finish before switching offline. When a new version is ready, choose **Update app** or close all instances and reopen the app.

## Deploy on GitHub Pages

1. Create a public, empty repository called `my-workout`. Keep workout backup files and personal information out of the repository.
2. Push this project to the `main` branch.
3. In **Settings → Pages**, choose **GitHub Actions** as the source. If the first push ran before Pages was enabled, the workflow may report `Get Pages site failed`. After setting the source, run **Deploy My Workout** from **Actions** on `main`.
4. Open the URL displayed under **Settings → Pages**. The default URL uses the repository subdirectory, so keep the app’s asset and manifest paths relative.

GitHub also supports **Deploy from a branch → main → / (root)** for this project. Use that setting if you publish the files without the workflow. It uses the version written in `sw.js`.

## Install on iPhone

1. Open the published app URL in Safari.
2. Tap **Share**.
3. Tap **Add to Home Screen**. Enable **Open as Web App** if Safari offers it.
4. Tap **Add**.
5. Launch **My Workout** from the Home Screen while online once to let its offline files finish downloading.

## Assets

The original exercise diagrams, app icons, and generated homepage photograph are bundled locally. Manrope is bundled under its [SIL Open Font License](./assets/manrope-OFL.txt).
