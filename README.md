# SchoolManagementSystemUi

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.0.4.

## Progressive Web App and offline data

The production build includes a web app manifest and service worker. It uses a **Network First** strategy for every API method: requests are sent to the API first, successful responses are cached with a key that includes the method and request body, and failures use the matching cached response. If no cached response exists, the worker serves the corresponding Swagger-derived payload from `public/offline-data/api-fallbacks.json`. Unsupported API routes receive a JSON `503` response.

Service workers require a secure origin (HTTPS) or `localhost`. After deploying a new worker version, reload once to activate it.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

### Start UI, API, and PostgreSQL together

From this directory, run:

```bash
./start-local.sh
```

The script starts the Podman machine when needed, runs PostgreSQL from the API repository's local compose file, and starts the API and UI. Press `Ctrl+C` to stop all three services.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Pre-Commit Secret Scanning

This repository uses [Husky](https://typicode.github.io/husky/) and [Gitleaks](https://github.com/gitleaks/gitleaks) to scan staged changes and block commits containing secrets.

1. Install Gitleaks (required for pre-commit secret scanning):

   ```bash
   brew install gitleaks
   ```

2. Install npm dependencies (automatically configures Husky via `prepare`):

   ```bash
   npm install
   ```
