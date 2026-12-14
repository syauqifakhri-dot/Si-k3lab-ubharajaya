import pathlib
import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="SI-K3LAB | UBHARA JAYA",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="collapsed"
)

# Paksa latar terang & hilangkan ruang kosong bawaan Streamlit tanpa menyembunyikan kontainer utama
st.markdown(
    """
    <style>
        html, body, [data-testid="stAppViewContainer"], [data-testid="stMain"] {
            background-color: #F6FAF7 !important;
            color: #1e293b !important;
        }
        [data-testid="stHeader"], [data-testid="stToolbar"], #MainMenu, footer {
            display: none !important;
        }
        [data-testid="stMainBlockContainer"], .block-container {
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
        }
        [data-testid="stElementContainer"], [data-testid="stHtml"] {
            width: 100% !important;
        }
        iframe {
            width: 100% !important;
            min-height: 100vh !important;
            border: none !important;
            display: block !important;
            background-color: #F6FAF7 !important;
        }
    </style>
    """,
    unsafe_allow_html=True
)

base_dir = pathlib.Path(__file__).parent

html_content = (base_dir / "index.html").read_text(encoding="utf-8")
css_content = (base_dir / "style.css").read_text(encoding="utf-8")
js_content = (base_dir / "app.js").read_text(encoding="utf-8")

# Gabungkan CSS & JS ke dalam HTML
full_html = html_content.replace(
    '<link rel="stylesheet" href="style.css">',
    f"<style>\n{css_content}\n</style>"
).replace(
    '<script src="app.js"></script>',
    f"<script>\n{js_content}\n</script>"
)

components.html(full_html, height=3600, scrolling=True)
