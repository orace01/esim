#!/usr/bin/env python3
"""Parcours critique E2E TrekSIM (fixtures, aucun débit réel).

Lance soit le serveur Node (SQLite temporaire) soit le Worker Cloudflare local
(`--worker` / E2E_BACKEND=worker, Durable Object SQLite + assets statiques Wrangler),
puis pilote Chromium via Playwright. Aucune donnée réelle, aucun secret affiché.
"""
import base64
import json
import os
import secrets
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

APP_DIR = Path(__file__).resolve().parent.parent


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_healthz(base: str, proc: subprocess.Popen, timeout: float = 15.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        if proc.poll() is not None:
            raise RuntimeError("Le serveur s'est arrêté avant d'être prêt.")
        try:
            with urllib.request.urlopen(f"{base}/healthz", timeout=1) as response:
                if response.status == 200:
                    return
        except (urllib.error.URLError, TimeoutError):
            time.sleep(0.15)
    raise RuntimeError("Le serveur n'a pas répondu sur /healthz.")


def run_node(args, env, timeout=30):
    result = subprocess.run(
        ["node", *args], cwd=APP_DIR, env=env, capture_output=True, text=True, timeout=timeout
    )
    if result.returncode != 0:
        raise RuntimeError(f"Échec node {' '.join(args)} : {result.stderr.strip()[:400]}")
    return result.stdout


def worker_vars(base: str, bootstrap_token: str) -> list[str]:
    values = {
        "APP_ENV": "development",
        "APP_URL": base,
        "APP_ENCRYPTION_KEY": base64.b64encode(secrets.token_bytes(32)).decode(),
        "PAYMENT_PROVIDER": "fixture",
        "ALLOW_FIXTURE_PAYMENTS": "1",
        "SUPPLIER_PROVIDER": "fixture",
        "TRUST_PROXY": "0",
        "AUTO_SEED_DEMO": "1",
        "ADMIN_BOOTSTRAP_TOKEN": bootstrap_token,
    }
    args: list[str] = []
    for key, value in values.items():
        args.extend(["--var", f"{key}:{value}"])
    return args


def bootstrap_admin(base: str, bootstrap_token: str, email: str, password: str) -> None:
    payload = json.dumps({"email": email, "password": password}).encode("utf-8")
    request = urllib.request.Request(
        base + "/api/admin/bootstrap",
        data=payload,
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {bootstrap_token}"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=15) as response:
        if response.status != 201:
            raise RuntimeError(f"Bootstrap admin inattendu : HTTP {response.status}")


def main() -> int:
    backend = os.environ.get("E2E_BACKEND", "node").lower()
    if "--worker" in sys.argv:
        backend = "worker"
    if backend not in ("node", "worker"):
        raise SystemExit(f"Backend E2E inconnu : {backend}")

    tmpdir = Path(tempfile.mkdtemp(prefix="treksim-e2e-"))
    db_path = tmpdir / "e2e.sqlite"
    port = free_port()
    base = f"http://127.0.0.1:{port}"
    admin_email = "admin-e2e@example.test"
    admin_password = "Admin-E2E-" + secrets.token_urlsafe(18)
    member_email = "voyageur-e2e@example.test"
    member_password = "Membre-E2E-" + secrets.token_urlsafe(18)

    console_errors: list[str] = []
    failed_requests: list[str] = []
    proc = None
    server_log = None
    worker_group = False
    try:
        if backend == "node":
            env = os.environ.copy()
            env.update({
                "APP_ENV": "development",
                "PORT": str(port),
                "APP_URL": base,
                "DATABASE_PATH": str(db_path),
                "APP_ENCRYPTION_KEY": base64.b64encode(secrets.token_bytes(32)).decode(),
                "PAYMENT_PROVIDER": "fixture",
                "ALLOW_FIXTURE_PAYMENTS": "1",
                "SUPPLIER_PROVIDER": "fixture",
                "TRUST_PROXY": "0",
            })

            seed_env = env.copy()
            seed_env["ADMIN_EMAIL"] = admin_email
            seed_env["ADMIN_PASSWORD"] = admin_password
            run_node(["--input-type=module", "-e", """
import { openDb } from './src/db-node.js';
import { seedDemo } from './scripts/seed-demo.js';
import { createUser } from './src/services/auth.js';
const db = openDb(process.env.DATABASE_PATH);
seedDemo(db);
await createUser(db, { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, role: 'admin' });
db.close();
"""], seed_env)

            server_log = open(tmpdir / "server.log", "w")
            proc = subprocess.Popen(["node", "server.js"], cwd=APP_DIR, env=env, stdout=server_log, stderr=subprocess.STDOUT)
            wait_healthz(base, proc)
        else:
            token = secrets.token_urlsafe(24)
            wrangler = APP_DIR / "node_modules" / ".bin" / "wrangler"
            if not wrangler.exists():
                raise RuntimeError("Wrangler introuvable : lancez npm install dans app/.")
            wrangler_env = os.environ.copy()
            wrangler_env["WRANGLER_HIDE_BANNER"] = "true"
            wrangler_env["NO_COLOR"] = "1"
            server_log = open(tmpdir / "worker.log", "w")
            cmd = [
                str(wrangler), "dev",
                "--ip", "127.0.0.1",
                "--port", str(port),
                "--persist-to", str(tmpdir / "wrangler-state"),
                *worker_vars(base, token),
            ]
            proc = subprocess.Popen(
                cmd, cwd=APP_DIR, env=wrangler_env, stdout=server_log, stderr=subprocess.STDOUT,
                start_new_session=True,
            )
            worker_group = True
            wait_healthz(base, proc, timeout=60.0)
            bootstrap_admin(base, token, admin_email, admin_password)
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(viewport={"width": 1280, "height": 900}, locale="fr-FR")
            page = context.new_page()
            page.on("pageerror", lambda err: console_errors.append(str(err)))
            page.on("requestfailed", lambda req: failed_requests.append(f"{req.method} {req.url}"))

            # 1. Accueil + navigation vers une destination.
            page.goto(base + "/", wait_until="networkidle")
            assert "TrekSIM" in page.title()
            assert page.locator(".demo-ribbon").inner_text().strip().startswith("Catalogue de démonstration")
            assert page.locator('a[href="/esim/portugal"]').count() >= 1
            page.screenshot(path=str(tmpdir / "home-desktop.png"), full_page=True)

            # Recherche « Où allez-vous ? » : suggestions, clavier, fermeture, navigation.
            search_input = page.locator("#destination-search")
            search_panel = page.locator("#destination-suggestions")
            assert not search_panel.is_visible(), "Suggestions fermées par défaut"
            search_input.click()
            search_input.type("jap", delay=40)
            search_panel.wait_for(state="visible")
            assert search_input.get_attribute("aria-expanded") == "true"
            assert search_panel.locator(".suggestion-item").count() == 1
            assert "Japon" in search_panel.locator(".suggestion-item").first.inner_text()
            page.keyboard.press("ArrowDown")
            assert search_panel.locator('.suggestion-item[aria-selected="true"]').count() == 1
            page.keyboard.press("Escape")
            assert not search_panel.is_visible(), "Échap referme les suggestions"
            assert search_input.get_attribute("aria-expanded") == "false"
            search_input.fill("asie")
            search_panel.wait_for(state="visible")
            assert search_panel.locator(".suggestion-item").count() >= 2
            search_input.fill("etats")
            search_panel.wait_for(state="visible")
            assert "États-Unis" in search_panel.locator(".suggestion-item").first.inner_text()
            search_input.fill("zzzz")
            search_panel.wait_for(state="visible")
            assert search_panel.locator(".suggestion-empty").count() == 1
            search_input.fill("jap")
            search_panel.wait_for(state="visible")
            page.keyboard.press("ArrowDown")
            page.keyboard.press("Enter")
            page.wait_for_url("**/esim/japon")
            assert page.locator("h1").inner_text().strip() == "eSIM Japon"
            page.goto(base + "/destinations", wait_until="networkidle")
            assert page.locator(".destination-card").count() == 196
            assert "196 destinations" in page.locator(".results-bar").inner_text()
            page.locator('.filter-chip:has-text("Europe")').click()
            page.wait_for_url("**region=Europe**")
            assert page.locator(".destination-card").count() == 50
            assert page.locator('a[href="/esim/japon"]').count() == 0
            page.locator('.filter-chip:has-text("Toutes")').click()
            page.wait_for_url("**/destinations")
            page.fill("#q", "etats")
            page.press("#q", "Enter")
            page.wait_for_url("**q=etats**")
            assert page.locator(".destination-card").count() == 1
            assert "États-Unis" in page.locator(".destination-card").first.inner_text()
            page.goto(base + "/", wait_until="networkidle")

            page.click('a.card-arrow[href="/esim/portugal"]')
            page.wait_for_url("**/esim/portugal")
            assert page.locator("h1").inner_text().strip() == "eSIM Portugal"
            assert page.locator(".country-plan").count() == 4
            assert page.locator(".related-country-card").count() >= 1
            assert page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1") is False

            # Sélection dynamique : le récapitulatif suit le forfait choisi.
            page.locator('[data-plan-option]:has(input[value="demo-portugal-3go-15j"])').click()
            assert page.locator('input[value="demo-portugal-3go-15j"]').is_checked()
            assert page.locator("[data-summary-data]").inner_text() == "3 Go"
            assert page.locator("[data-summary-validity]").inner_text() == "15 jours"
            page.screenshot(path=str(tmpdir / "destination-desktop.png"), full_page=True)
            page.locator('[data-plan-option]:has(input[value="demo-portugal-1go-7j"])').click()

            # 2. Commande invité : formulaire, validation CGV, paiement simulé.
            page.locator("[data-plan-submit]").click()
            page.wait_for_url("**/commande?offre=demo-portugal-1go-7j")
            assert page.locator("h1").inner_text().strip() == "Finaliser votre commande"
            assert "4,90" in page.locator(".summary-total").inner_text()

            # Sans case CGV, le navigateur bloque l'envoi (required).
            page.fill("#email", "voyageur-e2e@example.test")
            page.check("#terms")
            page.click('button[type="submit"]:has-text("Payer")')
            page.wait_for_url("**/demo-paiement/**")
            assert "Paiement de démonstration" in page.content()
            assert "aucun débit réel" in page.locator(".alert-info").inner_text().lower()

            page.screenshot(path=str(tmpdir / "demo-payment.png"), full_page=True)
            page.click('button[value="confirm"]')
            page.wait_for_url("**/order/**")
            assert page.locator("h2").first.inner_text().strip() == "Votre eSIM est prête"
            assert page.locator('img[alt^="QR code"]').count() == 1
            assert "LPA:1$demo.treksim.invalid$DEMO-TRK-" in page.locator("#lpa-value").inner_text()
            assert "Démonstration" in page.locator(".alert-warning").inner_text()
            order_reference = page.locator(".order-head h1").inner_text().strip()
            assert order_reference.startswith("TRK-"), order_reference
            assert page.locator('[data-copy-target="lpa-value"]').count() == 1
            page.screenshot(path=str(tmpdir / "order-delivered.png"), full_page=True)

            # Rafraîchissement : la livraison reste disponible et identique.
            page.reload(wait_until="networkidle")
            assert page.locator('img[alt^="QR code"]').count() == 1
            assert "LPA:1$demo.treksim.invalid$DEMO-TRK-" in page.locator("#lpa-value").inner_text()

            # 3. Inscription / compte client.
            account_ctx = browser.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR")
            account_page = account_ctx.new_page()
            account_page.on("pageerror", lambda err: console_errors.append(str(err)))
            account_page.goto(base + "/", wait_until="networkidle")
            overflow = account_page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
            assert overflow is False, "Débordement horizontal sur mobile (accueil)"

            # Recherche mobile : suggestions dans l'écran, fermeture Échap.
            mobile_search = account_page.locator("#destination-search")
            mobile_search.click()
            mobile_search.type("tha", delay=40)
            mobile_panel = account_page.locator("#destination-suggestions")
            mobile_panel.wait_for(state="visible")
            assert "Thaïlande" in mobile_panel.locator(".suggestion-item").first.inner_text()
            mobile_box = mobile_panel.bounding_box()
            assert mobile_box and mobile_box["x"] >= 0 and mobile_box["x"] + mobile_box["width"] <= 390.5
            assert account_page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1") is False
            account_page.keyboard.press("Escape")
            assert not mobile_panel.is_visible(), "Échap referme les suggestions mobiles"

            # Catalogue complet et filtres par région sur mobile.
            account_page.goto(base + "/destinations", wait_until="networkidle")
            assert account_page.locator(".destination-card").count() == 196
            assert account_page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1") is False
            account_page.locator('.filter-chip:has-text("Europe")').click()
            account_page.wait_for_url("**region=Europe**")
            assert account_page.locator(".destination-card").count() == 50
            account_page.goto(base + "/", wait_until="networkidle")

            # Menu mobile repliable : fermé par défaut, ouverture, fermeture clavier et navigation.
            nav_toggle = account_page.locator("[data-nav-toggle]")
            site_menu = account_page.locator("#site-menu")
            assert nav_toggle.is_visible(), "Bouton menu mobile visible"
            assert nav_toggle.get_attribute("aria-expanded") == "false"
            assert not site_menu.is_visible(), "Menu mobile fermé par défaut"
            nav_toggle.click()
            assert nav_toggle.get_attribute("aria-expanded") == "true"
            assert site_menu.is_visible(), "Menu mobile déplié"
            assert account_page.locator('#site-menu a[href="/destinations"]').is_visible()
            menu_box = site_menu.bounding_box()
            assert menu_box and menu_box["x"] >= 0 and menu_box["x"] + menu_box["width"] <= 390.5
            assert menu_box["y"] + menu_box["height"] <= 844, "Menu mobile contenu dans l'écran"
            account_page.keyboard.press("Escape")
            assert nav_toggle.get_attribute("aria-expanded") == "false"
            assert not site_menu.is_visible(), "Menu mobile fermé avec Échap"
            account_page.screenshot(path=str(tmpdir / "home-mobile.png"), full_page=True)
            nav_toggle.click()
            assert site_menu.is_visible()
            account_page.locator('#site-menu a[href="/inscription"]').click()
            account_page.wait_for_url("**/inscription")
            account_page.fill("#register-email", member_email)
            account_page.fill("#register-password", member_password)
            account_page.fill("#register-confirm", member_password)
            account_page.click('button[type="submit"]')
            account_page.wait_for_url("**/compte**")
            assert f"Bonjour, {member_email}" in account_page.locator("h1").inner_text()
            assert "Aucune commande pour le moment" in account_page.content()

            # Commande connectée : rattachée au compte.
            account_page.goto(base + "/esim/japon", wait_until="networkidle")
            assert account_page.locator(".country-plan").count() == 4
            assert account_page.locator("[data-mobile-buy-bar]").is_visible()
            assert account_page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1") is False
            account_page.screenshot(path=str(tmpdir / "destination-mobile.png"), full_page=True)
            account_page.locator("[data-mobile-plan-submit]").click()
            account_page.wait_for_url("**/commande?offre=demo-japon-1go-7j")
            assert account_page.input_value("#email") == member_email
            account_page.check("#terms")
            account_page.click('button[type="submit"]:has-text("Payer")')
            account_page.wait_for_url("**/demo-paiement/**")
            account_page.click('button[value="confirm"]')
            account_page.wait_for_url("**/order/**")
            page.wait_for_timeout(150)
            account_page.goto(base + "/compte", wait_until="networkidle")
            assert "Aucune commande pour le moment" not in account_page.content()
            assert "eSIM Japon" in account_page.content() or "Japon" in account_page.content()
            account_page.click("table a")
            account_page.wait_for_url("**/compte/commandes/**")
            assert account_page.locator('img[alt^="QR code"]').count() == 1

            # Déconnexion (depuis le menu mobile) puis reconnexion.
            nav_toggle.click()
            assert site_menu.is_visible()
            account_page.locator('#site-menu button:has-text("Déconnexion")').click()
            account_page.wait_for_url(base + "/**")
            account_page.goto(base + "/compte", wait_until="networkidle")
            assert "/connexion" in account_page.url
            account_page.fill("#login-email", member_email)
            account_page.fill("#login-password", member_password)
            account_page.click('button[type="submit"]')
            account_page.wait_for_url("**/compte**")
            assert member_email in account_page.locator("h1").inner_text()
            account_ctx.close()

            # 4. Back-office : connexion admin, commandes, détail, catalogue, audit.
            admin_ctx = browser.new_context(viewport={"width": 1280, "height": 900}, locale="fr-FR")
            admin_page = admin_ctx.new_page()
            admin_page.on("pageerror", lambda err: console_errors.append(str(err)))
            admin_page.goto(base + "/connexion", wait_until="networkidle")
            admin_page.fill("#login-email", admin_email)
            admin_page.fill("#login-password", admin_password)
            admin_page.click('button[type="submit"]')
            admin_page.wait_for_url("**/compte**")
            admin_page.goto(base + "/admin", wait_until="networkidle")
            assert admin_page.locator("h1").inner_text().strip() == "Tableau de bord"
            assert "Source catalogue" in admin_page.content()
            assert admin_page.locator(".admin-stats .stat-card").count() >= 6
            admin_page.screenshot(path=str(tmpdir / "admin-dashboard.png"), full_page=True)

            admin_page.goto(base + "/admin/commandes", wait_until="networkidle")
            assert order_reference in admin_page.content()
            admin_page.click(f'a:has-text("{order_reference}")')
            admin_page.wait_for_url("**/admin/commandes/**")
            assert "Livraison eSIM" in admin_page.content()
            assert "LPA:1$demo.treksim.invalid$DEMO-TRK-" not in admin_page.content()
            assert "AES-256-GCM" in admin_page.content()
            assert "Remboursement" in admin_page.content()
            admin_page.screenshot(path=str(tmpdir / "admin-order.png"), full_page=True)

            admin_page.goto(base + "/admin/catalogue", wait_until="networkidle")
            assert admin_page.locator(".admin-destination").count() == 196
            assert admin_page.locator("input[name='prix']").count() == 784
            admin_page.goto(base + "/admin/support", wait_until="networkidle")
            assert admin_page.locator("h1").inner_text().strip() == "Support"
            admin_page.goto(base + "/admin/audit", wait_until="networkidle")
            assert "order.created" in admin_page.content()
            assert "provisioning.succeeded" in admin_page.content()
            admin_ctx.close()
            browser.close()

        assert not console_errors, f"Erreurs JavaScript : {console_errors}"
        assert not failed_requests, f"Requêtes échouées : {failed_requests}"
        print(f"E2E OK ({backend}) — accueil, destination, commande invité, paiement démo, livraison QR, compte, admin.")
        if os.environ.get("E2E_SCREENSHOTS"):
            print(f"Captures : {tmpdir}")
        return 0
    finally:
        if proc is not None:
            if worker_group:
                try:
                    os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
                except ProcessLookupError:
                    pass
            else:
                proc.terminate()
            try:
                proc.wait(timeout=8)
            except subprocess.TimeoutExpired:
                if worker_group:
                    try:
                        os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
                    except ProcessLookupError:
                        pass
                else:
                    proc.kill()
        if server_log is not None:
            server_log.close()
        if not os.environ.get("E2E_SCREENSHOTS"):
            shutil.rmtree(tmpdir, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
