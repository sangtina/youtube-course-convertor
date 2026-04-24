const text = "Gravity is a fundamental interaction which causes mutual attraction between all things that have mass.";

// Blanking logic mock
const words = text.split(" ");
// Find a word longer than 5 chars
const candidates = words.filter(w => w.length >= 6);
const answer = candidates[0]; // e.g. "fundamental"
const question = text.replace(answer, "_______");
const options = [answer, "electromagnetic", "nuclear"];
// Shuffle options
options.sort(() => Math.random() - 0.5);

console.log(JSON.stringify({ question, options, answer }, null, 2));
