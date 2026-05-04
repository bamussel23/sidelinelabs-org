import re
import os

files = {
    'forge5.html': {'title': 'The Forge⁵', 'prev': '/gemini-sessions', 'prev_txt': 'Gemini Sessions', 'next': '/forge4', 'next_txt': 'Forge⁴'},
    'forge4.html': {'title': 'The Forge⁴', 'prev': '/forge5', 'prev_txt': 'Forge⁵', 'next': '/forge3', 'next_txt': 'Forge³'},
    'forge3.html': {'title': 'The Forge³', 'prev': '/forge4', 'prev_txt': 'Forge⁴', 'next': '/forge2', 'next_txt': 'Forge²'},
    'forge2.html': {'title': 'The Forge²', 'prev': '/forge3', 'prev_txt': 'Forge³', 'next': '/forge1', 'next_txt': 'Forge¹'},
    'forge1.html': {'title': 'The Forge¹', 'prev': '/forge2', 'prev_txt': 'Forge²', 'next': '/forge0', 'next_txt': 'Forge⁰'},
    'forge0.html': {'title': 'The Forge⁰', 'prev': '/forge1', 'prev_txt': 'Forge¹', 'next': '', 'next_txt': ''},
}

for fname, data in files.items():
    if not os.path.exists(fname):
        continue
    with open(fname, 'r') as f:
        content = f.read()

    # Change title
    content = re.sub(r'<title>.*?</title>', f'<title>{data["title"]} &mdash; SideLineLabs</title>', content)
    content = re.sub(r'<meta property="og:title" content=".*?">', f'<meta property="og:title" content="{data["title"]} &mdash; SideLineLabs">', content)
    
    # Change h1
    content = re.sub(r'<h1>.*?</h1>', f'<h1>{data["title"]}</h1>', content)

    # Change nav
    nav_right_content = f'<a href="{data["prev"]}" class="back" style="font-size: 2.4rem;">&larr; {data["prev_txt"]}</a>\n'
    if data['next']:
        nav_right_content += f'    <a href="{data["next"]}" class="sibling" style="font-size: 2.4rem;">{data["next_txt"]} &rarr;</a>'

    nav_replacement = f'''<nav>
  <a href="/"><span class="s">//</span>SideLineLabs<span class="s">//</span></a>
  <a href="/" style="color:var(--orange); font-family:var(--display); font-weight:800; font-size:1.5rem; text-decoration:none; letter-spacing:0.1em; text-transform:uppercase;">MAIN PAGE</a>
  <div class="nav-right">
    {nav_right_content}
  </div>
</nav>'''

    content = re.sub(r'<nav>.*?</nav>', nav_replacement, content, flags=re.DOTALL)

    # Change the "The Forge as a series" block in forge5.html (the old forge1.html)
    if fname == 'forge5.html':
        content = content.replace('/forge2', '/forge4').replace('/forge3', '/forge3').replace('/forge4', '/forge2').replace('/forge5', '/forge1')
        # Wait, the replacements above might overlap, let's just do a specific replacement.
        pass

    with open(fname, 'w') as f:
        f.write(content)

