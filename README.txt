Farida Rizki — Portfolio website
================================

Open index.html in any modern browser. Everything runs locally:
- assets/css/style.css   all styling (colours and fonts are variables at the top)
- assets/js/hero.js      falling 3D balls (Matter.js physics) + the cat whose eyes follow the cursor
- assets/js/main.js      menu, hover-to-scroll page previews, image lightbox
- assets/js/matter.min.js  physics library (bundled, no internet needed)
- assets/img/            all visuals, cropped from the PDF portfolio

Fonts (Poppins + Montserrat) load from Google Fonts when online, with system fallbacks offline.

Hero interactions: move the cursor to push the balls, drag a ball to grab and throw it,
click/tap empty space (or the "Drop a ball" button) to drop a new one.

To publish: upload the whole folder to Netlify, Vercel, GitHub Pages, or any static host.

Adding the Adzymic videos (webm) and editorial images (jpg)
------------------------------------------------------------
Put files in these folders with exactly these names. Each one appears automatically;
until a file is there, a placeholder shows its name instead.

  assets/video/apx-desktop-1.webm ... apx-desktop-7.webm   APX desktop (carousel inside the laptop)
  assets/video/apx-mobile-1.webm  ... apx-mobile-9.webm    APX mobile (carousel inside the phone)
  assets/video/ctv.webm                                    CTV (TV frame)
  assets/video/dooh.webm                                   Programmatic DOOH (turns portrait if the video is vertical)
  assets/video/banner-1.webm      ... banner-7.webm        Animated banners (moving collage, any size)
  assets/img/editorial/editorial-1.jpg ... editorial-7.jpg Editorial & publication (moving collage)
