# SM's Bodyweight Push/Pull/Legs

A phone app for tracking the r/bodyweightfitness routine of the same name. It runs in the browser, works offline, and keeps your workouts on your phone.

## Put it on your iPhone

1. Open the app's web address in Safari.
2. Tap Share, then Add to Home Screen.
3. Open it from the new icon and log your workouts there. Safari and the Home Screen icon keep separate records.

On Android, open it in Chrome and choose Add to Home screen from the menu.

## The routine

Six workouts, in the post's order: Push 1, Pull 1, Legs 1, Push 2, Pull 2, Legs 2. Push 1 has one extra exercise. The post then takes a rest day.

They are not tied to weekdays. The app suggests the next one, and you choose its date. You can plan ahead, log a day you forgot, or change the date of a saved workout.

## Change the workout

You can do this inside the app. Open My goals to change an exercise, its sets or its target, or to add a step that is not listed.

## Keep your workouts safe

Your records exist only on your phone. Clearing the browser's data or deleting the app can erase them. Open Settings, then Export backup, and save the file somewhere else. Restore from backup reads it back.

## For developers

There is no build step.

```sh
python3 -m http.server 8000   # open http://localhost:8000
npm test                      # check the workout rules
```

- `data.js` holds the exercises, progressions and workouts.
- `logic.js` holds the rules for sets, records, moving up and what comes next.
- `app.js` holds the screens.
- `sw.js` makes it work offline. Add new pictures to its list.

## Credits

- The routine and progressions come from the Reddit post "SM's Bodyweight Push/Pull/Legs" and the r/bodyweightfitness wiki, except weighted push-ups and weighted ring dips, which were added. The warm-up lists and most form tips were written for this app.
- The ring dip drawings were added by the repo owner. The other exercise drawings in `art/` are from [Workout Guide](https://github.com/bryllim/workout-guide) by Bryl Lim, with poses from Everkinetic. They are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They were cropped and recolored, and their line weight was changed. The changed versions carry the same license.
- The Barlow fonts use the SIL Open Font License. See `fonts/OFL-LICENSE.txt`.
