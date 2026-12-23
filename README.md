# BankAI Demo

A static, interactive demo of the BankAI passwordless-agent proposal for **Daniel Dompreh**, with a starting BankAI account balance of **$545,000**.

## Project vision

The customer holds a digital ID card from the bank in their phone. When any app or AI agent wants to do something, the customer approves *that exact action* on their phone. The bank then issues a **pass that works for about 90 seconds, for that one purpose, from that one network location.**

This describes the proposed system, not functionality provided by this static demo.

## Features

- Responsive banking dashboard
- Add and remove simulated accounts at other banks; their demo balances are included in the dashboard total
- A digital wallet page and simulated approval flow
- 90-second scoped-pass simulation
- Enrollment catalog with five additional demo agents, plus revocation and restoration
- Transfer simulation
- Browser-local activity display
- Local browser persistence for demo state

This is a front-end reference prototype only. It does not connect to banks or provide real banking, authentication, cryptography, a real wallet or token, tamper-evident logging, downloaded agents, or financial services. Use fictional bank details only; never enter account numbers or passwords. Demo accounts and agent enrollment are stored only in this browser.

Open **Digital wallet** in the navigation or header to view the demo credential and recent decisions. Under **AI Agents**, select **Enroll** for an available agent, then choose it in **Request an action** to try an approval. Revoke or restore an enrolled agent from the same page.

Open **Linked banks** to add or remove a fictional account by entering a bank name, account name, and demo balance in USD. The dashboard total combines these amounts with the BankAI balance. Data stays in the browser and does not synchronize with any financial institution.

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
