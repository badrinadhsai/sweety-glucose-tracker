import { NotImplementedError } from '../lib/errors.js';

/**
 * Sign up and log in.
 *
 * Both functions return { token, user: { id, name, email } }. The routes in
 * routes/auth.routes.js already call them and send the response, so the shape
 * above is what the React client expects. Change it if you prefer, but keep
 * client/src/api/client.js in sync.
 *
 * TODO(candidate): implement both. This is assessed.
 */
export async function signup(input) {
  // Expected:
  //   1. validate input - name present, email looks like an email, password
  //      long enough. Throw ApiError.badRequest(<message>) when it fails.
  //   2. reject a duplicate email with ApiError.conflict(MESSAGES.emailTaken).
  //      Emails are case-insensitive: compare lower(email).
  //   3. hash the password with bcrypt (bcryptjs is installed, 10 salt rounds)
  //      and store ONLY the hash. Never log or return the plain password.
  //   4. insert the user, sign a JWT with sub = user id, and return the shape
  //      above with the password hash stripped out.
  //
  // Checked by: signing up, then looking at the users row - password_hash must
  // start with $2 and must not equal the password; signing up twice with the
  // same email must be a 409, including with different letter case.
  throw new NotImplementedError('signup');
}

export async function login(input) {
  // Expected:
  //   1. look the user up by lower(email).
  //   2. compare the submitted password with the stored hash using bcrypt.compare.
  //   3. on any failure answer the SAME 401 message (MESSAGES.credentialsInvalid)
  //      so the API does not reveal which emails have accounts.
  //   4. on success return the same { token, user } shape as signup.
  //
  // Checked by: correct password returns 200 and a token; wrong password and
  // unknown email both return 401 with the same message.
  throw new NotImplementedError('login');
}
