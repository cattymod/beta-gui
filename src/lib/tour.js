const ONBOARDING_KEY = 'cattymod:onboardingCompleted';
const TOUR_KEY = 'cattymod:tourCompleted';

const AUTOSET = `javascript:(()=>{const waitFor=(fn,timeout=5000)=>new Promise((resolve,reject)=>{const start=Date.now();const observer=new MutationObserver(()=>{const result=fn();if(result){observer.disconnect();resolve(result)}else if(Date.now()-start>timeout){observer.disconnect();reject()}});observer.observe(document.body,{childList:true,subtree:true,attributes:true});const result=fn();if(result){observer.disconnect();resolve(result)}setTimeout(()=>{observer.disconnect();reject()},timeout)});const run=async()=>{const edit=await waitFor(()=>[...document.querySelectorAll('span')].find(e=>e.textContent.trim()==='Edit'));(edit.closest('button,[role="button"]')||edit).click();const advanced=await waitFor(()=>[...document.querySelectorAll('li')].find(e=>e.textContent.trim()==='Advanced Settings'));advanced.click();const dialog=await waitFor(()=>document.querySelector('[role="dialog"][aria-label="Advanced Settings"]'));const size=[...dialog.querySelectorAll('div')].find(e=>e.textContent.includes('Custom Stage Size:')&&e.querySelectorAll('input[type="number"]').length===2);if(!size)throw Error('Stage size inputs not found');const inputs=size.querySelectorAll('input[type="number"]');const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;[640,360].forEach((v,i)=>{const input=inputs[i];input.focus();setter.call(input,String(v));input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true}));input.dispatchEvent(new KeyboardEvent('keyup',{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true}));});const fencing=[...dialog.querySelectorAll('label')].find(e=>e.textContent.trim()==='Remove Fencing');if(!fencing)throw Error('Remove Fencing not found');const checkbox=fencing.querySelector('input[type="checkbox"]');if(!checkbox.checked)checkbox.click();const overlay=dialog.closest('.ReactModal__Overlay');if(!overlay)throw Error('Overlay not found');overlay.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));overlay.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));overlay.click();};run().catch(e=>alert('Bookmarklet: '+e.message));})();`;

function isCompleted(key) {
    try {
        return localStorage.getItem(key) === 'true';
    } catch {
        return false;
    }
}

function shouldShowOnboarding() {
    return !isCompleted(ONBOARDING_KEY) &&
        !isCompleted(TOUR_KEY);
}

// Automatically start onboarding when this script loads.
function initializeCattyMod() {
    if (shouldShowOnboarding()) {
        startOnboarding();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeCattyMod, {
        once: true
    });
} else {
    initializeCattyMod();
}


// ---------------------------------------------
// ONBOARDING
// ---------------------------------------------


function startOnboarding() {
    if (document.getElementById('cattymod-onboarding')) return;
    if (isCompleted(ONBOARDING_KEY) || isCompleted(TOUR_KEY)) return;

    const root = document.createElement('div');
    root.id = 'cattymod-onboarding';

    root.innerHTML = `
<style>
#cattymod-onboarding{position:fixed;inset:0;z-index:2147483647;background:#10182799;backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif;color:#202b40;animation:cmfade .25s}
#cattymod-onboarding *{box-sizing:border-box}
#cattymod-onboarding .frame{width:min(700px,calc(100% - 28px));max-height:90vh;overflow:auto;background:white;border-radius:23px;box-shadow:0 25px 90px #0005;display:flex;position:relative;animation:cmup .35s cubic-bezier(.2,.8,.2,1)}
#cattymod-onboarding .left{width:31%;min-width:180px;background:linear-gradient(145deg,#e4f2ff,#c5e2ff);display:flex;align-items:center;justify-content:center;padding:20px}
#cattymod-onboarding .left img{width:100%;max-width:190px;object-fit:contain}
#cattymod-onboarding .left img.paintbrush{animation:cmsway 2.4s ease-in-out infinite;transform-origin:50% 85%}
#cattymod-onboarding .right{flex:1;min-width:0;padding:42px 34px 27px;display:flex;flex-direction:column;justify-content:center}
#cattymod-onboarding .title{font-size:26px;font-weight:850;line-height:1.2;margin:0 0 13px;letter-spacing:-.7px;color:#172b49}
#cattymod-onboarding .body{font-size:14px;color:#728096;line-height:1.7;margin:0 0 22px}
#cattymod-onboarding .eyebrow{font-size:11px;font-weight:850;letter-spacing:1.2px;color:#2585e8;margin-bottom:10px}
#cattymod-onboarding .next{border:0;border-radius:11px;background:#2585e8;color:white;padding:13px 20px;font-size:14px;font-weight:750;cursor:pointer;transition:.2s}
#cattymod-onboarding .next:hover{background:#126bc7;transform:translateY(-2px)}
#cattymod-onboarding .next:disabled{opacity:.45;cursor:not-allowed;transform:none}
#cattymod-onboarding .close{position:absolute;right:14px;top:13px;border:0;background:#eef5fc;color:#68809b;border-radius:50%;width:31px;height:31px;font-size:20px;cursor:pointer;z-index:3}
#cattymod-onboarding .choices{display:grid;grid-template-columns:1fr 1fr;gap:11px;margin-bottom:19px}
#cattymod-onboarding .choice{border:2px solid #e4ebf3;border-radius:14px;padding:15px 12px;background:white;text-align:left;cursor:pointer;transition:.2s;color:#263750}
#cattymod-onboarding .choice:hover{border-color:#80b9f1;background:#f6faff}
#cattymod-onboarding .choice.selected{border-color:#2585e8;background:#eff7ff;box-shadow:0 0 0 3px #2585e81a}
#cattymod-onboarding .choice .symbol{font-size:26px;display:block;margin-bottom:9px}
#cattymod-onboarding .choice strong{display:block;font-size:13px;margin-bottom:5px}
#cattymod-onboarding .choice small{display:block;color:#8290a3;font-size:11px;line-height:1.5}
#cattymod-onboarding .step{display:flex;gap:5px;margin-top:19px}
#cattymod-onboarding .step span{height:4px;width:24px;border-radius:9px;background:#e5ebf3}
#cattymod-onboarding .step span.active{background:#2585e8}
#cattymod-onboarding .typeform{width:100%;min-height:220px;margin:0 0 16px}
#cattymod-onboarding .typeform [data-tf-live]{width:100%;min-height:220px}
#cattymod-onboarding .right.final{text-align:center;align-items:center}
@keyframes cmfade{from{opacity:0}to{opacity:1}}
@keyframes cmup{from{opacity:0;transform:translateY(15px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes cmsway{0%,100%{transform:rotate(-11deg)}50%{transform:rotate(11deg)}}
@media(prefers-reduced-motion:reduce){#cattymod-onboarding *{animation:none!important;transition:none!important}}
@media(max-width:560px){#cattymod-onboarding .frame{flex-direction:column}#cattymod-onboarding .left{width:100%;min-width:0;height:115px;padding:8px}#cattymod-onboarding .left img{height:100px;width:100px}#cattymod-onboarding .right{padding:25px 22px}#cattymod-onboarding .title{font-size:23px}}
</style>
<div class="frame">
<button class="close" aria-label="Close">×</button>
<div class="left"><img class="illustration" src="https://codetorch.net/about-popup/WavingHand.png" alt="Waving Hand"></div>
<div class="right">
<div class="content"></div>
<div class="step"><span class="active"></span><span></span><span></span><span></span></div>
</div>
</div>`;

    document.body.appendChild(root);

    let page = 0;
    let selected = null;

    const content = root.querySelector('.content');
    const img = root.querySelector('.illustration');
    const steps = root.querySelectorAll('.step span');
    const right = root.querySelector('.right');

    // Close onboarding and mark it as completed.
    function closeOnboarding() {
        try {
            localStorage.setItem(ONBOARDING_KEY, 'true');
        } catch (error) {
            console.error('CattyMod could not save onboarding completion:', error);
        }

        root.remove();
    }

    function render() {
        content.style.animation = 'none';
        void content.offsetWidth;
        content.style.animation = 'cmup .25s ease';

        right.classList.toggle('final', page === 3);
        steps.forEach((s, i) => s.classList.toggle('active', i === page));
        img.classList.toggle('paintbrush', page === 2);

        if (page === 0) {
            img.src = 'https://codetorch.net/about-popup/WavingHand.png';

            content.innerHTML = `
<div class="eyebrow">WELCOME TO CATTYMOD</div>
<p class="title">Welcome aboard! 👋</p>
<p class="body">CattyMod is a Scratch mod that supercharges projects with powerful features to make them run faster and better. We're excited to have you here! Let's get you set up.</p>
<button class="next" id="cm-next">Let's get started! →</button>`;

        } else if (page === 1) {
            img.src = 'https://codetorch.net/about-popup/ThinkingFace.png';

            content.innerHTML = `
<div class="eyebrow">LET'S GET TO KNOW YOU</div>
<p class="title">A little about you...</p>
<p class="body">We'd love to learn a little more about you! Feel free to fill out this quick form.</p>
<div class="typeform"><div data-tf-live="01M93KR5YK6D4NFMNJERSCXQAB"></div></div>
<button class="next" id="cm-next">Next! →</button>`;

            const formScriptUrl = 'https://embed.typeform.com/next/embed.js';
            let script = document.querySelector('script[data-cattymod-typeform]');

            if (!script) {
                script = document.createElement('script');
                script.src = formScriptUrl;
                script.async = true;
                script.dataset.cattymodTypeform = 'true';
                document.head.appendChild(script);
            } else if (window.tf && typeof window.tf.load === 'function') {
                window.tf.load();
            }

        } else if (page === 2) {
            img.src = 'https://em-content.zobj.net/source/microsoft-3D-fluent/473/paintbrush_1f58c-fe0f.png';

            content.innerHTML = `
<div class="eyebrow">PERSONALIZE YOUR EXPERIENCE</div>
<p class="title">Choose your default layout</p>
<p class="body">Which layout would you like CattyMod to use? Pick whichever feels right. You can always change your mind later!</p>
<div class="choices">
<button class="choice ${selected === 'TurboWarp Style' ? 'selected' : ''}" data-layout="TurboWarp Style"><span class="symbol">⚡</span><strong>TurboWarp Style</strong><small>A familiar, classic TurboWarp-inspired experience.</small></button>
<button class="choice ${selected === 'Unsandboxed Style' ? 'selected' : ''}" data-layout="Unsandboxed Style"><span class="symbol">🚀</span><strong>Unsandboxed Style</strong><small>Choose the Unsandboxed-style experience.</small></button>
</div>
<button class="next" id="cm-finish" style="width:100%" ${selected ? '' : 'disabled'}>Finish Setup ✓</button>`;

            content.querySelectorAll('.choice').forEach(b => {
                b.onclick = () => {
                    selected = b.dataset.layout;
                    render();
                };
            });

            content.querySelector('#cm-finish').onclick = () => {
                if (!selected) return;
                page = 3;
                render();
            };

        } else {
            img.src = 'https://codetorch.net/about-popup/WavingHand.png';

            content.innerHTML = `
<div class="eyebrow">YOU'RE ALL SET!</div>
<p class="title">Welcome to CattyMod! 👋</p>
<p class="body">Your setup is complete. Have fun coding! We can't wait to see what amazing projects you create. 💙</p>
<button class="next" id="cm-done">Let's go! →</button>`;

            content.querySelector('#cm-done').onclick = () => {
                try {
                    if (selected === 'Unsandboxed Style') {
                        localStorage.setItem(
                            'cattymod:bookmarklet',
                            JSON.stringify(['Autoset Recommended Settings'])
                        );

                        localStorage.setItem(
                            'cattymod:bookmarklet:Autoset-Recommended-Settings',
                            AUTOSET
                        );
                    }

                    localStorage.setItem(ONBOARDING_KEY, 'true');
                } catch (error) {
                    console.error('CattyMod could not save onboarding settings:', error);
                }

                root.remove();
                location.reload();
            };
        }

        const next = content.querySelector('#cm-next');

        if (next) {
            next.onclick = () => {
                page++;
                render();
            };
        }
    }

    // Close button.
    root.querySelector('.close').onclick = closeOnboarding;

    // Clicking the backdrop.
    root.addEventListener('click', e => {
        if (e.target === root) closeOnboarding();
    });

    render();
}


// ---------------------------------------------
// TOUR
// ---------------------------------------------

export function startTour(onComplete) {
    // Do not start before onboarding has been completed.
    if (!isCompleted(ONBOARDING_KEY)) return;

    // Do not replay a completed tour.
    if (isCompleted(TOUR_KEY)) return;

    // Prevent multiple tour instances.
    if (window.__cattyModTour) return;

    setTimeout(() => {
        // Check everything again after the delay.
        if (!isCompleted(ONBOARDING_KEY)) return;
        if (isCompleted(TOUR_KEY)) return;
        if (window.__cattyModTour) return;

        startTourNow(onComplete);
    }, 500);
}

function startTourNow(onComplete) {
    function getTarget(step) {
        if (step.sel) return document.querySelector(step.sel);

        if (step.text) {
            var spans = document.querySelectorAll('span');

            for (var i = 0; i < spans.length; i++) {
                if (spans[i].textContent.trim().toLowerCase() === step.text.toLowerCase()) {
                    return spans[i].closest('.menu-bar_menu-bar-item_oLDa-') || spans[i];
                }
            }
        }

        return null;
    }

    function markTourCompleted() {
        localStorage.setItem(TOUR_KEY, 'true');
    }

    var steps = [
        {
            type: 'welcome',
            title: 'Welcome to CattyMod!',
            desc: "Hey! Let's take a quick look around!"
        },
        {
            type: 'target',
            text: 'Settings',
            position: 'below',
            desc: 'Here you can configure CattyMod.'
        },
        {
            type: 'target',
            text: 'File',
            position: 'below',
            desc: 'Open, save, and create new projects here.'
        },
        {
            type: 'target',
            text: 'Edit',
            position: 'below',
            desc: 'Here you can configure your project and undo changes.'
        },
        {
            type: 'target',
            sel: '.sa-find-wrapper',
            position: 'below',
            desc: 'This is the Find Box! Search for blocks in your project by typing their names.'
        },
        {
            type: 'target',
            sel: '.gui_blocks-wrapper_1ccgf, .blocklySvg, .scratchCategoryMenu',
            position: 'middle',
            desc: 'This is where you can code using blocks!'
        },
        {
            type: 'target',
            sel: '.stage_stage_1fD7k',
            position: 'below',
            desc: 'Here is the Stage, where your project comes to life!'
        },
        {
            type: 'target',
            sel: '.controls_controls-container_2xinB',
            position: 'below',
            desc: 'Use these controls to start, pause, and stop your project.'
        },
        {
            type: 'end',
            title: 'Tour Complete',
            desc: "That's it for the tour! Have fun!"
        }
    ];

    var currentStep = 0;

    var overlay = document.createElement('div');
    overlay.id = 'cm-tour-overlay';
    overlay.style.cssText =
        'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:999999;pointer-events:none;font-family:sans-serif;';

    document.body.appendChild(overlay);

    var style = document.createElement('style');
    style.id = 'cm-tour-styles';

    style.textContent = `
    @keyframes cmPulse {
      0% { box-shadow: 0 0 0 0 rgba(76,151,255,0.8), 0 0 12px rgba(76,151,255,0.3); }
      50% { box-shadow: 0 0 0 9px rgba(76,151,255,0.15), 0 0 25px rgba(76,151,255,0.65); }
      100% { box-shadow: 0 0 0 15px rgba(76,151,255,0), 0 0 12px rgba(76,151,255,0.3); }
    }
    @keyframes cmOpen {
      0% { opacity:0; transform:translate(-50%,-46%) scale(.75); }
      65% { opacity:1; transform:translate(-50%,-52%) scale(1.04); }
      100% { opacity:1; transform:translate(-50%,-50%) scale(1); }
    }
    @keyframes cmClose {
      from { opacity:1; transform:translate(-50%,-50%) scale(1); }
      to { opacity:0; transform:translate(-50%,-46%) scale(.8); }
    }
    @keyframes cmStepIn {
      from { opacity:0; transform:translateY(12px) scale(.96); }
      to { opacity:1; transform:translateY(0) scale(1); }
    }
    @keyframes cmEndIn {
      0% { opacity:0; transform:translate(-50%,-45%) scale(.7) rotate(-3deg); }
      65% { opacity:1; transform:translate(-50%,-52%) scale(1.05) rotate(1deg); }
      100% { opacity:1; transform:translate(-50%,-50%) scale(1) rotate(0); }
    }
    .cm-highlight {
      outline:4px solid #4C97FF !important;
      outline-offset:3px !important;
      border-radius:5px !important;
      background-color:rgba(76,151,255,.12) !important;
      animation:cmPulse 1.8s infinite !important;
      position:relative;
      z-index:999998 !important;
    }
    .cm-box {
      position:fixed;
      background:#fff;
      border-radius:16px;
      padding:32px;
      box-shadow:0 15px 45px rgba(0,0,0,.3);
      border:1px solid #e0e0e0;
      width:420px;
      pointer-events:auto;
      color:#333;
      font-family:system-ui,-apple-system,sans-serif;
      box-sizing:border-box;
      text-align:center;
      opacity:0;
    }
    .cm-box-small { width:290px; padding:20px; border-radius:12px; text-align:left; }
    .cm-icon-box {
      width:56px;height:56px;background:#eef4ff;color:#4C97FF;
      border-radius:14px;display:flex;align-items:center;justify-content:center;
      margin:0 auto 16px;animation:cmStepIn .5s ease both;
    }
    .cm-box h3 {
      margin:0 0 10px;font-size:22px;color:#111;
      display:flex;align-items:center;justify-content:center;gap:8px;
    }
    .cm-box-small h3 { font-size:17px;justify-content:flex-start; }
    .cm-box p { margin:0 0 24px;font-size:15px;color:#555;line-height:1.5; }
    .cm-box-small p { margin-bottom:16px;font-size:13px;text-align:left; }
    .cm-close {
      position:absolute;top:16px;right:16px;background:none;border:none;
      cursor:pointer;color:#888;display:flex;align-items:center;
      justify-content:center;padding:6px;border-radius:6px;
    }
    .cm-close:hover { color:#000;background:#f0f0f0; }
    .cm-btn-group { display:flex;gap:10px;justify-content:flex-end;align-items:center; }
    .cm-box:not(.cm-box-small) .cm-btn-group { justify-content:center; }
    .cm-btn {
      border:none;padding:10px 20px;border-radius:8px;cursor:pointer;
      font-weight:600;font-size:14px;transition:background .2s,transform .2s;
      display:inline-flex;align-items:center;gap:6px;
    }
    .cm-btn:hover { transform:translateY(-2px); }
    .cm-btn-primary { background:#4C97FF;color:#fff; }
    .cm-btn-primary:hover { background:#3373CC; }
    .cm-btn-sec { background:#e4e6eb;color:#333; }
    .cm-btn-sec:hover { background:#d8dadf; }
  `;

    document.head.appendChild(style);

    var box = document.createElement('div');
    box.className = 'cm-box';
    overlay.appendChild(box);

    window.__cattyModTour = true;

    var originalPushState = history.pushState;
    var originalReplaceState = history.replaceState;

    function cleanup() {
        document.querySelectorAll('.cm-highlight').forEach(el => {
            el.classList.remove('cm-highlight');
        });

        overlay.remove();
        style.remove();

        window.removeEventListener('popstate', checkTourURL);

        if (history.pushState === wrappedPushState) {
            history.pushState = originalPushState;
        }

        if (history.replaceState === wrappedReplaceState) {
            history.replaceState = originalReplaceState;
        }

        delete window.__cattyModTour;
    }

    function checkTourURL() {
        if (
            window.location.pathname === '/' ||
            window.location.pathname === '/fullscreen'
        ) {
            cleanup();
        }
    }

    var wrappedPushState = function(...args) {
        originalPushState.apply(this, args);
        checkTourURL();
    };

    var wrappedReplaceState = function(...args) {
        originalReplaceState.apply(this, args);
        checkTourURL();
    };

    history.pushState = wrappedPushState;
    history.replaceState = wrappedReplaceState;

    window.addEventListener('popstate', checkTourURL);

    function closeTour() {
        markTourCompleted();
        box.style.animation = 'cmClose .3s ease forwards';

        setTimeout(() => {
            cleanup();

            if (typeof onComplete === 'function') {
                onComplete();
            }
        }, 300);
    }

    function render() {
        if (!window.__cattyModTour) return;

        document.querySelectorAll('.cm-highlight').forEach(el => {
            el.classList.remove('cm-highlight');
        });

        var step = steps[currentStep];
        box.innerHTML = '';
        box.style.animation = 'none';

        var closeBtn = document.createElement('button');
        closeBtn.className = 'cm-close';
        closeBtn.innerHTML = `
<svg width="20" height="20" viewBox="0 0 24 24"
fill="none" stroke="currentColor" stroke-width="2.5"
stroke-linecap="round" stroke-linejoin="round">
<line x1="18" y1="6" x2="6" y2="18"></line>
<line x1="6" y1="6" x2="18" y2="18"></line>
</svg>`;
        closeBtn.onclick = closeTour;
        box.appendChild(closeBtn);

        if (step.type === 'welcome' || step.type === 'end') {
            box.classList.remove('cm-box-small');
            box.style.top = '50%';
            box.style.left = '50%';
            box.style.transform = 'translate(-50%,-50%)';

            var iconBox = document.createElement('div');
            iconBox.className = 'cm-icon-box';

            iconBox.innerHTML = step.type === 'welcome' ? `
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-flag preview-icon"><path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/></svg>` : `
<svg width="28" height="28" viewBox="0 0 24 24"
fill="none" stroke="currentColor" stroke-width="2"
stroke-linecap="round" stroke-linejoin="round">
<polyline points="20 6 9 17 4 12"></polyline>
</svg>`;

            box.appendChild(iconBox);
        } else {
            box.classList.add('cm-box-small');

            var target = getTarget(step);

            if (target) {
                target.classList.add('cm-highlight');

                var rect = target.getBoundingClientRect();
                var top;
                var left = rect.left;

                if (step.position === 'below') {
                    top = rect.bottom + 14;
                    if (top + 190 > window.innerHeight) top = rect.top - 200;
                } else if (step.position === 'middle') {
                    top = rect.top + (rect.height - 150) / 2;
                    left = rect.left + (rect.width - 290) / 2;
                } else {
                    top = rect.top + rect.height / 2 - 75;
                }

                if (left + 290 > window.innerWidth) {
                    left = window.innerWidth - 310;
                }

                left = Math.max(10, left);
                top = Math.max(10, top);

                box.style.top = top + 'px';
                box.style.left = left + 'px';
                box.style.transform = 'none';
            } else {
                box.style.top = '50%';
                box.style.left = '50%';
                box.style.transform = 'translate(-50%,-50%)';
            }
        }

        var title = document.createElement('h3');
        title.textContent = step.title || (step.text ? step.text : 'Step ' + currentStep);
        box.appendChild(title);

        var desc = document.createElement('p');
        desc.textContent = step.desc;
        box.appendChild(desc);

        var btnGroup = document.createElement('div');
        btnGroup.className = 'cm-btn-group';

        if (step.type === 'welcome') {
            var skipBtn = document.createElement('button');
            skipBtn.className = 'cm-btn cm-btn-sec';
            skipBtn.textContent = 'Skip';
            skipBtn.onclick = closeTour;
            btnGroup.appendChild(skipBtn);

            var startBtn = document.createElement('button');
            startBtn.className = 'cm-btn cm-btn-primary';
            startBtn.textContent = "Let's go!";

            startBtn.onclick = function() {
                currentStep++;
                render();
            };

            btnGroup.appendChild(startBtn);

        } else if (step.type === 'end') {
            var endBtn = document.createElement('button');
            endBtn.className = 'cm-btn cm-btn-primary';
            endBtn.textContent = 'End Tour';
            endBtn.onclick = closeTour;
            btnGroup.appendChild(endBtn);

        } else {
            var nextBtn = document.createElement('button');
            nextBtn.className = 'cm-btn cm-btn-primary';
            nextBtn.textContent = 'Next';

            nextBtn.onclick = function() {
                currentStep++;
                render();
            };

            btnGroup.appendChild(nextBtn);
        }

        box.appendChild(btnGroup);

        if (step.type === 'welcome') {
            box.style.animation = 'cmOpen .55s cubic-bezier(.2,.8,.2,1) forwards';
        } else if (step.type === 'end') {
            box.style.animation = 'cmEndIn .65s cubic-bezier(.2,.8,.2,1) forwards';
        } else {
            box.style.animation = 'cmStepIn .3s ease forwards';
        }
    }

    render();
}
