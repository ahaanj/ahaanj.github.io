// Ordered by the chapter cues in catalog.ts. Each node describes a component,
// its visible output and a design decision or implementation detail.
export const diagrams:Record<string,[string,string,string][]>={
 keynote:[
  ['Study deck','Pick an anatomy term to see its definition and diagram together.','The card keeps its term, definition and optional illustration together. The same record is used for copying, recall and review.'],
  ['PDF.js','Choose the pages you want to study. The importer reads their text and looks for figures.','PDF.js gives the importer page boundaries and positions. Keeping page numbers through generation gives each candidate figure a useful clue.'],
  ['Figure matcher','For a card about the heart, a figure captioned “Heart” on the same textbook page ranks ahead of an unrelated illustration.','The JavaScript matcher gives an exact term match 10 points and adds 4 if the figure falls within the card’s source pages. This helps distinguish several figures on one page.'],
  ['Recall check','Type an explanation from memory. If something is missing, try the same card again.','Copying checks characters directly. Recall compares meaning and offers manual checking when an automatic checker is unavailable. The browser keeps the round position.'],
  ['Shared deck','Open a link to practice the deck in another browser.','A stable share link points to the creator’s deck. Updates can reach the same link while a visitor keeps their own practice progress.']
 ],
 unimate:[
  ['Voice input','A student talks through their to-do list, then reviews the tasks.','The original app uses SwiftUI. This browser walkthrough supplies a sample note so visitors can follow the data flow without microphone access.'],
  ['Cortex','Tasks are ranked so that time-sensitive work can come first.','The team connected the planner to Snowflake Cortex. The preview shows the ranked result using sample tasks.'],
  ['Time window','Changing the gap before class changes what fits in it.','The time budget is separate from task priority. Reducing the budget lets a shorter task fit even when a longer one ranks higher.'],
  ['Focus timer','Start a focused block for one task from the plan.','Selecting a task carries its duration into the timer. The browser example runs locally.'],
  ['Calendar','The day view brings the plan back together.','I built calendar and reminder actions for the iOS planner. The portfolio example keeps the schedule inside the browser.']
 ],
 phantom:[
  ['MapLibre GL','Select a reserve to draw the area under review.','A polygon identifies the project footprint. React keeps the map selection and findings panel on the same project. The example reserve is fictional.'],
  ['Spatial controls','Find nearby, unprotected areas that make a useful comparison.','Turf.js supports spatial comparisons between areas. The control gives a reference for estimating what might have happened without protection.'],
  ['Time series','Compare forest loss in the two areas across years.','Keeping observations by year makes it possible to inspect the trend behind an aggregate. The map example pairs illustrative boundaries with measured forest loss.'],
  ['Baseline audit','Compare what the project claims with what the controls suggest.','The claimed baseline and the control estimate have different origins. Exposing both lets a reviewer question the assumptions behind the difference.'],
  ['jsPDF','Export a report from the results panel.','The browser uses jsPDF to turn the selected project and findings into a portable record.']
 ],
 dynamic:[
  ['WPF shell','The compact bar opens a tool without taking over the desktop.','The original is a Windows 11 app written in C# with WPF and XAML. The web preview recreates a selection of the controls.'],
  ['Timer','Set a countdown and keep track of the time remaining.','The timer’s remaining time and its expanded controls have separate roles. Collapsing the controls lets the timer keep counting.'],
  ['Calculator','Run a calculation in the same strip.','The calculator takes over the expanded area. Its input and result fit in the shared window without opening an additional desktop tool.'],
  ['Text viewport','Read a moving script while keeping the rest of the screen visible.','A scrolling text view keeps the script inside a bounded area. Speed controls change the reading pace independently of the text.'],
  ['Compact view','Close the active tool to reclaim screen space.','The shell returns to its compact layout. The browser adaptation demonstrates the interaction within a web page.']
 ],
 flight:[
  ['Motion sensors','Follow the vehicle as it accelerates after liftoff.','Arduino firmware in C++ samples motion alongside GPS and pressure. The example replay uses simulated readings.'],
  ['Barometer','Watch air pressure fall during ascent.','The barometric reading gives an independent way to interpret the climb. The replay aligns the pressure sample with the current time.'],
  ['SD logger','The board records the readings for later inspection.','Writing to an SD card keeps the record on the vehicle. A compatible log can be read by the browser locally.'],
  ['Descent trace','Find the turn from climb to descent.','Time-ordered records make the change in altitude visible. A GPS fix adds location to the record when available.'],
  ['Replay cursor','Scrub back to inspect a moment during the flight.','The browser replay reads the selected record for the plots and numeric displays. Scrubbing changes the record being viewed without changing the log.']
 ]
}
