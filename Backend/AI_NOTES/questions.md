Q1. Why use Zod when you already have Mongoose schema?

Answer:

"Mongoose validates database documents, whereas Zod validates the structure of AI-generated responses before storing them. Since AI responses can vary, Zod ensures consistent output."

Q2. Why not directly save Gemini response?

Answer:

"AI output is probabilistic. Directly saving it can create inconsistent database structures. Schema validation ensures reliable data."

Q3. Why generate HTML before PDF?

Answer:

"HTML provides flexible formatting and styling. Puppeteer can render that HTML like a browser and convert it into a professional PDF."

Q4. Why keep Gemini logic separate from controllers?

Answer:

"Separating AI service logic keeps controllers clean and makes the Gemini integration reusable and easier to maintain."

