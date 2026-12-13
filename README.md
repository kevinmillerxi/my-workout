# My Workout

My Workout is a five-day beginner workout plan and tracker that runs in the browser and installs on the iPhone Home Screen. It uses HTML, CSS, and JavaScript. Workout history, notes, weights, and unfinished sessions are stored in the app’s local browser storage.

## Use the app

Choose any day from **Workouts**. Swipe left for the next exercise, swipe right for the previous one, or use the buttons. Warm-ups appear before the numbered exercises on strength days. Check off sets as you go and select **Finish workout** at the last exercise to add the session to your weekly history. You can leave a box unchecked for an exercise you skip.

The rest timer offers 60- and 90-second countdowns. Its end time is saved so the displayed countdown is accurate after a suspension or reload. The app displays when rest has finished while the exercise screen is open.

The week runs from Monday through Sunday in the device’s local time. Finishing a workout counts that workout once per week on the weekly cards. The workout log keeps every individual session. The strength chart shows up to 12 logged sessions per exercise, scaled to the unit in the latest entry.

Use **Progress → Workout backup** to export a JSON file or import one. Imports merge completed sessions by ID and keep the newer unfinished session for each workout day. Keep your backup file private. If you move to another device, change site addresses, or use a Home Screen app with separate storage from Safari, export from the original copy and import into the new one.

## Review the program before use

Ask a physiotherapist experienced in osteoporosis to review the program and illustrations, taking into account bone density, fracture history, and postoperative restrictions. Follow your care team’s individualized medical advice.

The original exercise diagrams depict a middle-aged woman and use paired poses with arrows. All 16 diagrams are flagged in the app for physiotherapist review. The homepage photograph is decorative and is separate from the instructional diagrams.

The app’s **Exercise safety** screen links to guidance from [Mayo Clinic](https://www.mayoclinic.org/diseases-conditions/osteoporosis/in-depth/osteoporosis/art-20044989) and the [Royal Osteoporosis Society](https://theros.org.uk/information-and-support/exercise/exercise-for-bones/).

## Edit the workout plan

Open [program.js](./program.js). A workout has an optional warm-up and a list of exercises. Change the number of sets or the displayed target by editing a line like this one:

```js
step("leg-press", 2, "10–12 reps"),
```

The arguments are the exercise key, the number of checkboxes, and the prescription shown on screen. A timed activity with one checkbox uses a line such as `step("brisk-walk", 1, "25–30 min")`. Keep each exercise key unique within a workout and keep existing workout IDs and exercise keys stable so drafts, previous weights, and charts remain linked.

Edit the exercise instructions and form tips in `EXERCISES`. Set `weight: true` for exercises that log resistance. If you add an illustration, put a WebP with the exercise key under `assets/exercises/`, add its description to the exercise’s `art` object, and add the key to `ILLUSTRATIONS` in [sw.js](./sw.js). Republish after editing. Bump `CACHE_VERSION` in `sw.js` when serving directly or publishing from a branch. The included deployment workflow uses the commit SHA automatically.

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
