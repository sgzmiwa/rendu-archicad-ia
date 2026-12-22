# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///

# /// tapir
# category = "import-export"
# archicad-versions = [25, 26, 27, 28, 29, 30]
# min-tapir-version = "1.7.3"
# changes = "model"
# ///

"""Rendu IA

Ouvre l'Atelier Archicad dans ton navigateur : capture de la vue 3D, références, prompt et rendu
réaliste généré avec ton abonnement ChatGPT (app ChatGPT de bureau connectée, sans clé API).
Ne modifie aucun élément du bâtiment ; seule une caméra peut être ajoutée, si tu la demandes.

Par Steven Guigoz (architectes.ai), https://github.com/sgzmiwa/rendu-archicad-ia
"""
import sys
import webbrowser
from pathlib import Path

SCRIPT_NAME = "Rendu IA"
SCRIPTS = Path(__file__).resolve().parent / "scripts"


def main():
    # Le palette passe --port (et parfois --host, --token) : l'atelier détecte lui-même
    # tous les Archicad ouverts, ces arguments sont donc ignorés.
    if not (SCRIPTS / "demarrer.py").is_file():
        print(f"{SCRIPT_NAME} : dossier incomplet (scripts/ manquant). Clique sur « Reload scripts... ».")
        return 1
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(SCRIPTS))
    import atelier as ac
    import connecteur as c
    import demarrer

    try:
        ac.codex_executable()
        codex = True
    except ac.Problem:
        codex = False

    try:
        state = demarrer.open_service(c.PANEL)
    except ac.Problem as err:
        print(f"{SCRIPT_NAME} : {err}")
        return 1

    url = state["interface"]
    webbrowser.open(url)
    print(f"{SCRIPT_NAME} : atelier ouvert dans le navigateur ({url}).")
    if not codex:
        print("Pour générer les rendus, installe l'app ChatGPT de bureau et connecte-toi. "
              "En attendant, la capture et le prompt fonctionnent.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
