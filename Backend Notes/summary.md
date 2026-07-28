-> A middleware is simply a function that sits between the incoming request and the final route/controller.
It can:
modify the request,
modify the response,
stop the request,
or pass it along.
e.g.->(req, res, next) => {
    console.log("Request received");
    next();
    }

-> Creating resources uses:
POST
because POST sends data in the request body.

->JWT stands for JSON Web Token
It is simply a string that proves who the user is.

->A Model is an object through which you interact with MongoDB.
Without a model, you cannot do things like
create()
find()
findOne()
deleteOne()
updateOne()
findById()
The model provides all of these database methods.

-> HTTP status codes:
Code	Meaning
200	Success
201	Created
400	Bad Request
401	Unauthorized
404	Not Found
500	Internal Server Error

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

-> Hashing is a one-way mathematical transformation.Original Password
        ↓
      Hash Function
        ↓
Encrypted-looking string
We can't reverse it.
Bcrypt is a password hashing library. It is specifically designed for passwords.With salt,same password produces different hashes.In this,we used 10 rounds of salt generation.