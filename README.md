# BankAI Demo

A static, interactive demo of the BankAI passwordless-agent proposal for **Daniel Dompreh**, with a displayed account total of **$545,000**.

## Project vision

The customer holds a digital ID card from the bank in their phone. When any app or AI agent wants to do something, the customer approves *that exact action* on their phone. The bank then issues a **pass that works for about 90 seconds, for that one purpose, from that one network location.**

This describes the proposed system, not functionality provided by this static demo.

## Features

- Responsive banking dashboard
- A digital wallet page and simulated approval flow
- 90-second scoped-pass simulation
- Enrollment catalog with five additional demo agents, plus revocation and restoration
- Transfer simulation
- Browser-local activity display
- Local browser persistence for demo state

This is a front-end reference prototype only. It does not provide real banking, authentication, cryptography, a real wallet or token, tamper-evident logging, downloaded agents, or financial services. The five catalog agents are simulated, and enrollment is stored only in this browser.

Open **Digital wallet** in the navigation or header to view the demo credential and recent decisions. Under **AI Agents**, select **Enroll** for an available agent, then choose it in **Request an action** to try an approval. Revoke or restore an enrolled agent from the same page.

## Run locally

Open `index.html` directly, or serve the directory:

```powershell
python -m http.server 8080
```

Visit `http://localhost:8080`.

## Deploy to GitHub Pages

1. Create a GitHub repository and push this directory.
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, select **GitHub Actions**.
4. Push to the `main` branch. The included workflow deploys the demo.

The GitHub Actions workflow is in `.github/workflows/deploy.yml`.
