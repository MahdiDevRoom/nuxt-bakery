import express from 'express';
import cors from 'cors';
import session from 'express-session';

import env from './configs/env.js';
import db from './sql/db.js';
import SessionStore from './utils/session.store.js';
import * as route from './routes/index.js';

// --- App ------------------------------------------------
const app = express();

// --- Session Store --------------------------------------
const sessionStore = new SessionStore(db);

// --- Middlewares ----------------------------------------
app.use(cors({
  origin: env.CLIENT_ORIGIN,
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  name: 'bakery-session',
  secret: env.SESSION_SECRET,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
}));

// --- Routes ---------------------------------------------
app.use('/', route.index);
app.use('/auth', route.auth);
app.use('/api', route.public);

// --- Errors ---------------------------------------------
app.use((_,res,__) => res.status(404).send('Route Not Found'));
app.use((_, __,res,___) => res.status(500).send('Server Error'));


// --- Server ---------------------------------------------
app.listen(env.PORT, () => console.log(`Server is running on port ${env.PORT}`));
