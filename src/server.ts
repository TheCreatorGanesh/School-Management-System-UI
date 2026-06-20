import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import {join} from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
app.use(express.json());

// Handle Chrome DevTools .well-known requests gracefully to prevent default Express 404 CSP warnings
app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  res.status(200).json({});
});

const angularApp = new AngularNodeAppEngine();

// In-memory admissions database for server session to process real HTTP requests
const serverAdmissions = new Map<string, {
  id: string;
  kidFullName: string;
  dateOfBirth: string;
  grade: string;
  academicYear: string;
  status: string;
  guardians: {
    fullName: string;
    relationship: string;
    phoneNumber: string;
    email: string;
    isPrimary: boolean;
  }[];
  startedAt: string;
  submittedAt?: string;
}>();

let nextAdmissionIndex = 106; // seeded past initial ones (S-101 to S-105)

// 1. POST /api/admissions/start
app.post('/api/admissions/start', (req, res) => {
  try {
    const { kidFullName, dateOfBirth, grade, academicYear } = req.body;
    
    if (!kidFullName || !dateOfBirth || !grade || !academicYear) {
      return res.status(400).json({ error: 'Missing required dossier fields' });
    }

    const admissionId = `S-${nextAdmissionIndex++}`;
    const dossier = {
      id: admissionId,
      kidFullName,
      dateOfBirth,
      grade,
      academicYear,
      status: 'APPLICATION_STARTED',
      guardians: [],
      startedAt: new Date().toISOString()
    };
    
    serverAdmissions.set(admissionId, dossier);

    return res.status(201).json({
      admissionId,
      kidFullName,
      status: 'APPLICATION_STARTED',
      startedAt: dossier.startedAt
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return res.status(500).json({ error: msg });
  }
});

// 2. POST /api/admissions/:id/guardian
app.post('/api/admissions/:id/guardian', (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, relationship, phoneNumber, email, isPrimary } = req.body;

    const dossier = serverAdmissions.get(id);
    if (!dossier) {
      return res.status(404).json({ error: `Dossier with ID ${id} not found.` });
    }

    if (!fullName || !relationship || !phoneNumber || !email) {
      return res.status(400).json({ error: 'Missing required guardian contact fields.' });
    }

    const guardian = { fullName, relationship, phoneNumber, email, isPrimary: !!isPrimary };
    dossier.guardians.push(guardian);

    return res.status(200).json({
      admissionId: id,
      guardianFullName: fullName,
      isPrimary: !!isPrimary,
      message: `Guarantor contact associations built successfully for DossierID ${id}.`
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return res.status(500).json({ error: msg });
  }
});

// 3. POST /api/admissions/:id/submit
app.post('/api/admissions/:id/submit', (req, res) => {
  try {
    const { id } = req.params;
    const dossier = serverAdmissions.get(id);
    if (!dossier) {
      return res.status(404).json({ error: `Dossier with ID ${id} not found.` });
    }

    dossier.status = 'DOCUMENTS_UPLOADED';
    dossier.submittedAt = new Date().toISOString();

    return res.status(200).json({
      admissionId: id,
      status: 'DOCUMENTS_UPLOADED',
      submittedAt: dossier.submittedAt,
      message: `Application dossier ${id} successfully finalized and pushed into Admissions review queue.`
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return res.status(500).json({ error: msg });
  }
});


// serve secondary or main routes

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
