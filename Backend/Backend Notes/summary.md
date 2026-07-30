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


-> Hashing is a one-way mathematical transformation.Original Password
        ↓
      Hash Function
        ↓
Encrypted-looking string
We can't reverse it.
Bcrypt is a password hashing library. It is specifically designed for passwords.With salt,same password produces different hashes.In this,we used 10 rounds of salt generation.


A JWT is a digital identity card.It contains information about you.JWT secret key is what only backend knows and is like a digital sign with which token is signed which ensures the genuiness of user or id.

Example payload:
{
  "id": "12345",
  "username": "shivani"
}

A token is simply a piece of data that proves something.
JWT is one type of token.

There are many token types:

JWT Token
OAuth Access Token
Refresh Token
API Token

A cookie is just storage inside the browser.It stores small pieces of data.It might contain unnecessary information as well as the important ones like jwt.