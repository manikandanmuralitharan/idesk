
Hiring task — Build and run a service request tracker
Candidate brief

Build a small application that lets people submit and track internal service requests, such as a broken laptop or a software access request. You can use any language, framework, database, or hosting platform. A local app is fine if we can run it by following your README.
What the app should do
1. Create a request with a title, description, and priority. New requests start as Open.
2. View requests in a list and filter them by status.
3. Update a request from Open to In Progress to Resolved.
4. Save requests so they are still available after the app restarts.
5. Handle errors by showing clear messages for missing required fields or invalid updates.
A simple web interface, an API with example commands, or a command-line app is acceptable.
What to submit
- Source code we can access.
- A README with setup instructions, the commands to run the app and tests, and a short note on one technical decision.
- A few automated tests covering request creation, a status update, and invalid input.
Timebox: Up to 3 hours. Authentication, cloud deployment, and polished design are optional. If you run out of time, describe what remains in the README.
How we’ll assess it
Area	Weight	What we’ll look for
End-to-end functionality	40%	We can create, filter, and update a request, and the data survives a restart.
Code quality	25%	The code is readable and the design choices fit the scope.
Reproducibility	20%	We can run the app and tests from the README.
Validation and tests	15%	The app handles invalid input and the tests cover the main workflow.