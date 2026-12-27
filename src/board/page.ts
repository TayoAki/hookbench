/** The board's page. Its behaviour is in public/board.js and its looks are in public/board.css. */
export const page = (v: string, mine: boolean) => `<!DOCTYPE html>
<html lang="en" data-mode="${mine ? "mine" : "shared"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hookbench</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/icon.svg">
<link rel="stylesheet" href="/base.css?v=${v}">
<link rel="stylesheet" href="/board.css?v=${v}">
</head>
<body class="home">
<header class="bar">
  <button class="brand" id="home" aria-label="Hookbench, start screen"><i aria-hidden="true"><b></b><b></b><b></b></i><h1>Hookbench</h1></button>
  <button class="plain" id="boards" aria-haspopup="dialog"><span class="lg">Past searches</span><span class="sm">Searches</span></button>
  <button class="plain" id="tpl" aria-haspopup="dialog">Templates</button>
  <button class="plain" id="view" aria-pressed="false">List view</button>
  <span id="kept" role="status"></span>
  <button class="go" id="copy">Copy plan</button>
  <button class="plain" id="acct" aria-haspopup="dialog">Account</button>
</header>
<form id="ask">
  <input id="topic" name="topic" autocomplete="off" maxlength="120" aria-label="Topic to research" placeholder="Enter a topic">
  <button class="go" id="go" type="submit">Research</button>
</form>
<div id="body">
<section id="hv"><div class="in">
  <h2>What do you make videos about?</h2>
  <form class="tape" id="ask1"><input id="topic1" autocomplete="off" maxlength="120" aria-label="Topic to research" placeholder="Enter a topic"><button>Research</button></form>
  <div class="chips" id="chips"></div>
  <button class="all" id="paste">Turn a viral video into a template</button>
  <h3>Past searches</h3>
  <p id="sm" role="status" hidden></p>
  <div class="shelf" id="shelf"></div>
  <button class="all" id="sa" hidden></button>
</div></section>

<main id="stage" tabindex="0" aria-label="Research board. Drag to move, scroll or pinch to zoom.">
  <div id="world"><svg id="wires" aria-hidden="true"></svg><div id="nodes"></div></div>
  <div id="note" role="status" hidden></div>
  <div class="dock" id="dock"><div><button data-z="out" aria-label="Zoom out">&minus;</button><button data-z="one" id="pct" aria-label="Zoom to 100%">100%</button><button data-z="in" aria-label="Zoom in">+</button><button data-z="fit">Fit</button><button data-z="undo" id="undo" disabled>Undo</button></div><nav id="steps" aria-label="Jump to a step"></nav></div>
</main>

<section id="list" hidden aria-label="Video plan as a list"></section>
<aside id="panel" aria-label="Details" hidden><div id="phd"></div><div id="pv" hidden></div><div id="pc"></div></aside>
</div>
<dialog id="dlg" aria-labelledby="dh"><header><h2 id="dh"></h2><button class="btn" id="dx">Close</button></header><div class="in" id="db"></div></dialog>

<dialog id="past" class="side" aria-labelledby="pt"><header><h2 id="pt">Past searches</h2><button class="btn" id="px">Close</button></header><div class="top"><button class="go" id="pn">New search</button><input id="pf" autocomplete="off" aria-label="Find a past search" placeholder="Find a past search" hidden><p id="pm" role="status" hidden></p></div><ul id="pl"></ul><p class="foot"><button class="link" id="acct2">Account and editing style</button></p></dialog>
<dialog id="bank" class="side" aria-labelledby="bt"><header><h2 id="bt">Templates</h2><button class="btn" id="bx">Close</button></header><div id="bh"></div><div id="bv" hidden></div><div id="bc"></div></dialog>
<dialog id="draft" aria-labelledby="dft"><header><h2 id="dft"></h2><button class="btn" id="dfx">Close</button></header><p id="dfn"></p><div id="dfb"><div id="dfl"><div id="reel"><img id="rp" alt=""><p id="rc"></p><p id="rt"></p><p id="rg"></p><i id="rm"></i><p id="rs"></p><div id="rb"><i></i></div><button id="rx" tabindex="-1" aria-hidden="true"><i><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg></i></button></div><div id="dv" hidden></div><div class="ct"><button class="go" id="dfp">Play</button><span id="dfm"></span></div></div><ol id="dfs"></ol></div></dialog>
<script src="/board.js?v=${v}" defer></script>
</body>
</html>`;
