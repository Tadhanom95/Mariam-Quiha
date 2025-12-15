# Deki Quiha Community — Deployment Guide

This repo contains a small Node/Express site. To get `www.dekiQuiha.com` pointing to this app you need two things:

1. Register the domain `dekiQuiha.com` at a registrar (Namecheap, Google Domains, GoDaddy, etc.).
2. Deploy the app to a public host (Render, Railway, Fly, DigitalOcean, etc.) and configure DNS.

I prepared deployment artifacts so you can deploy quickly. Summary of what's included:

- `Dockerfile` — containerized image for the app.
- `render.yaml` — configuration for Render (create a new Web Service and connect your GitHub repo).
- `.env.example` — sample environment variables (`ADMIN_PASS`, `PORT`).
- `.github/workflows/ci.yml` — basic CI workflow to run on push/PR.

Quick Render setup (recommended):
1. Create a Render account and connect your GitHub repository.
2. Create a new Web Service and choose to deploy from GitHub; select `main` branch.
3. Use the provided `render.yaml` or set build command `npm ci` and start command `node server.js`.
4. Set `ADMIN_PASS` in Render's dashboard to a secure value.
5. Add your custom domain `www.dekiQuiha.com` in Render dashboard and follow their DNS instructions (create CNAME for `www` to the assigned Render domain). For the root domain, use an ALIAS/ANAME record if your registrar supports it, or follow Render's recommendations for root domains.
6. Enable HTTPS (Render will issue an automatic Let's Encrypt certificate once DNS is set).

DNS quick notes for common registrars:
- For `www`: add a `CNAME` record `www` -> `<your-render-service>.onrender.com` (replace with value Render gives you).
- For root (`@`): if registrar supports `ALIAS` or `ANAME`, point `@` to the same host; otherwise use A records provided by your host.

Important: Uploaded files (under `uploads/`) are stored on the instance's filesystem; on many cloud hosts this is ephemeral. For production, consider using S3 or another object store for persistent uploads.

If you want, I can:
- Prepare a GitHub Actions workflow to build and push a Docker image to Docker Hub.
- Prepare a full Render/GitHub integration (I need your GitHub repo name and permission to add the render.yaml or you can enable the integration).
- Walk you through the registrar steps and add the DNS records for you if you grant me access to your registrar account.
