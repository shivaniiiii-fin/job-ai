1. Why do we use Express instead of Node's built-in http module?
-> Express simplifies routing, middleware, request parsing, and response handling.

2. Why is express called as a function (express()) instead of used directly?
-> Because the package exports a function that creates and returns an Express application instance.

3. What is middleware?
-> A function that executes during the request–response cycle before the final route handler, and can inspect, modify, or terminate the request.

4. What does express.json() do?
-> It parses incoming JSON request bodies and stores the result in req.body.

5. Why use app.use()?
-> To register middleware or mount routers. Middleware runs in the order it is registered.

6. Why keep routes in a separate file?
-> It separates URL definitions from business logic, making the project easier to organize and maintain.

1. What information is stored inside JWT?

A JWT contains a header, payload, and signature. The payload contains claims such as user ID, but sensitive information like passwords should never be stored.

2. Why do we store user ID in JWT?

Because after authentication, the server needs a way to identify the user making the request. The ID allows the server to fetch the user from the database.

3. Why is JWT called stateless authentication?

Because the server does not store session information. The token itself contains the required identity information and is verified using a secret key.

4. What happens if JWT_SECRET changes?

All previously generated tokens become invalid because their signatures cannot be verified with the new secret.

5. Difference between jwt.decode() and jwt.verify()?

decode() only reads the payload.

verify() checks:

signature
expiry
authenticity

Authentication uses verify().


1. Why is registerUserController asynchronous?
-> Because it performs asynchronous operations such as querying MongoDB and hashing passwords.

2. Why use object destructuring with req.body?
-> It makes the code shorter and easier to read by extracting the needed properties into local variables.

3. What does findOne() return?
-> The first matching document if one exists.
null if no document matches.

4. What does MongoDB's $or operator do?
->It matches a document if any of the specified conditions are true.
Example
$or: [
    { username },
    { email }
]
means "find a user whose username matches or whose email matches."