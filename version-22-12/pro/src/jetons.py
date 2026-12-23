# couleurs : chaleureux clair / sombre, noir et blanc clair / sombre
LUM="""--bg:#faf9f7;--segon:#fff;--surface:#fff;--sunk:#f5f2ed;--field:#fff;--line:#e8e4dd;--line2:#d2cabe;--fg:#24211c;--muted:#635b50;--hov:#f1ede6;--trk:#e5dfd5;--accent-ink:#fff;
  --c-titre:#6a4fd0;--c-cours:#2468c4;--c-prat:#17794f;--c-memo:#b25410;--ok:#16764a;--okbg:#e9f5ef;--ko:#b3372c;--kobg:#fcf0ed;
  --pop:0 18px 50px rgba(45,35,25,.2),0 2px 8px rgba(45,35,25,.08);--term:#15141b;--term-fg:#e9e6f0;--term-line:#2c2a36;--term-ps:#8fd6ae;--term-mut:#9c97ab;
  --side:#1d1a27;--side-fg:#e9e6f1;--side-mut:#a39db4;--side-line:#353044;--side-hov:#2a2637;--side-on:#3a3450;--side-onfg:#fff;--side-acc:#b3a1f7;--s-titre:#b3a1f7;--s-cours:#86b6f3;--s-prat:#76d3a3;--s-memo:#f3ac6e;color-scheme:light"""
NUIT="""--bg:#131217;--segon:#363242;--surface:#1c1b22;--sunk:#17161c;--field:#15141a;--line:#2e2c37;--line2:#484453;--fg:#ece9f1;--muted:#aaa5b6;--hov:#272531;--trk:#34313f;--accent-ink:#17141f;
  --c-titre:#b3a1f7;--c-cours:#86b6f3;--c-prat:#76d3a3;--c-memo:#f3ac6e;--ok:#6fd0a0;--okbg:#15291f;--ko:#f0a090;--kobg:#301d1a;
  --pop:0 18px 60px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.04);--term:#0c0b10;--term-fg:#e6e3ed;--term-line:#2a2833;--term-ps:#8fd6ae;--term-mut:#9490a2;
  --side:#0e0d13;--side-fg:#e6e2ef;--side-mut:#9c96ad;--side-line:#2a2734;--side-hov:#1d1b26;--side-on:#2b2739;--side-onfg:#fff;--side-acc:#b3a1f7;--s-titre:#b3a1f7;--s-cours:#86b6f3;--s-prat:#76d3a3;--s-memo:#f3ac6e;color-scheme:dark"""
LUMNB="""--bg:#fafafa;--segon:#fff;--surface:#fff;--sunk:#f4f4f4;--field:#fff;--line:#e2e2e2;--line2:#c6c6c6;--fg:#1c1c1c;--muted:#595959;--hov:#eee;--trk:#dcdcdc;--accent-ink:#fff;
  --c-titre:#262626;--c-cours:#262626;--c-prat:#262626;--c-memo:#262626;--ok:#1c1c1c;--okbg:#ededed;--ko:#1c1c1c;--kobg:#fff;
  --pop:0 18px 50px rgba(0,0,0,.2),0 2px 8px rgba(0,0,0,.08);--term:#141414;--term-fg:#ececec;--term-line:#2c2c2c;--term-ps:#fff;--term-mut:#9b9b9b;
  --side:#1a1a1a;--side-fg:#ececec;--side-mut:#a6a6a6;--side-line:#343434;--side-hov:#282828;--side-on:#3b3b3b;--side-onfg:#fff;--side-acc:#ececec;--s-titre:#ececec;--s-cours:#ececec;--s-prat:#ececec;--s-memo:#ececec;color-scheme:light"""
NUITNB="""--bg:#121212;--segon:#3c3c3c;--surface:#1b1b1b;--sunk:#161616;--field:#141414;--line:#2f2f2f;--line2:#4a4a4a;--fg:#ececec;--muted:#a9a9a9;--hov:#272727;--trk:#373737;--accent-ink:#111;
  --c-titre:#ececec;--c-cours:#ececec;--c-prat:#ececec;--c-memo:#ececec;--ok:#ececec;--okbg:#2c2c2c;--ko:#ececec;--kobg:#161616;
  --pop:0 18px 60px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.05);--term:#0b0b0b;--term-fg:#e8e8e8;--term-line:#2a2a2a;--term-ps:#fff;--term-mut:#959595;
  --side:#0d0d0d;--side-fg:#e8e8e8;--side-mut:#a0a0a0;--side-line:#2a2a2a;--side-hov:#1e1e1e;--side-on:#303030;--side-onfg:#fff;--side-acc:#ececec;--s-titre:#ececec;--s-cours:#ececec;--s-prat:#ececec;--s-memo:#ececec;color-scheme:dark"""
def pose(css):
    for k,v in dict(LUM=LUM,NUIT=NUIT,LUMNB=LUMNB,NUITNB=NUITNB).items():
        assert '/*%s*/'%k in css,k
        css=css.replace('/*%s*/'%k,v)
    return css
