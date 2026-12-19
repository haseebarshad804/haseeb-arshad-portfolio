Haseeb Arshad — portfolio website
=================================

Static site: plain HTML, CSS and JavaScript. No build step.

portfolio/
├── index.html                    page markup (every section is commented)
├── style.css                     all styles
├── js/
│   ├── main.js                   all behaviour
│   └── vendor/                   GSAP 3 + ScrollTrigger, Lenis (smooth scroll)
└── assets/
    ├── haseeb.jpg                About portrait, 880x1100 (4:5)
    ├── haseeb-sm.jpg             hero avatar + favicon, 280x280
    └── work/                     real product screenshots used on cards
        ├── powerhouse.jpg        Powerhouse
        ├── skillmatch.jpg        SkillMatch AI
        ├── abhi-1.jpg, abhi-2.jpg          Payments backend (store shots)
        ├── careflow-1.jpg, careflow-2.jpg  The Health Care (store shots)
        └── bg-*.jpg          card background photos from Unsplash (Unsplash
                              License; photographers credited in the footer)

Where things are
  style.css     The tokens at the top hold every colour and font.
                [data-theme="dark"] holds the dark values. Then the file runs
                section by section: loader, nav, hero, work, case study
                dialog, impact, about, experience, skills, process,
                principles, contact, footer, concept mockups, breakpoints,
                reduced motion, print.

  index.html    One project = one <article class="pcard" data-id="..."> in the
                #rail carousel: cover photo, headline number, text, stack,
                link. The row moves on its own and loops; drag, swipe or the
                arrows move it. Concept mockups for NDA work live in
                .mock-store and only show inside the case study dialog.

  js/main.js    Theme toggle (saved in localStorage), loader, smooth scroll,
                reveals, counters, the animated hero request graph, the project
                carousel, case study content (the CASES object), the
                experience timeline, skills ecosystem, horizontal process
                section, cursor and magnetic buttons.
                Reduced motion: everything shows in its final state with no
                smooth scroll or scroll-scrubbed animation.

Changing CSS or JS
  index.html loads style.css?v=N and js/main.js?v=N. Bump N after an edit so
  browsers don't keep the old file.

Running it locally
  python3 -m http.server 5173   then open http://localhost:5173

Putting it online
  Hosted on Netlify, connected to the GitHub repo. Every push to main
  deploys automatically (netlify.toml: no build, publish the root).
