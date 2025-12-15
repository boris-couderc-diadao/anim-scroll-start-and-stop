// ============================================================================
// INITIALISATION LENIS
// ============================================================================

const lenis = new Lenis({
    smoothWheel: true,
});

function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
}
requestAnimationFrame(raf);


// ============================================================================
// STEP SCROLL LOGIC
// ============================================================================

const stepSection = document.querySelector('.step-section');
const stepWrapper = document.querySelector('.step-wrapper');

if (stepSection && stepWrapper) {

    // ========================================
    // CONFIGURATION
    // ========================================

    const CONFIG = {
        TOTAL_STEPS: 4,
        DELTA_THRESHOLD: 10,
        STEP_DELAY: 500,
        SCROLL_OFFSET: 5
    };

    // ========================================
    // STATE
    // ========================================

    const state = {
        status: 'UP', // UP | DOWN | IN_ZONE
        step: null,
        canChangeStep: true,
        zoneStart: 0,
        zoneEnd: 0,
        stepHeight: 0
    };

    // ========================================
    // HELPER FUNCTIONS
    // ========================================

    const calculatePositions = () => {
        const rect = stepSection.getBoundingClientRect();
        const scrollY = lenis.scroll || window.scrollY;

        state.zoneStart = rect.top + scrollY;
        state.stepHeight = stepWrapper.offsetHeight || window.innerHeight;
        state.zoneEnd = state.zoneStart + (state.stepHeight * (CONFIG.TOTAL_STEPS - 1));
    };

    const applyStep = (step) => {
        const clamped = Math.min(Math.max(step, 1), CONFIG.TOTAL_STEPS);
        for (let i = 1; i <= CONFIG.TOTAL_STEPS; i++) {
            stepSection.classList.remove(`active-step--${i}`);
        }
        stepSection.classList.add(`active-step--${clamped}`);
        state.step = clamped;
    };

    const lockStepChange = () => {
        state.canChangeStep = false;
        setTimeout(() => {
            state.canChangeStep = true;
        }, CONFIG.STEP_DELAY);
    };

    const scrollToPosition = (position) => {
        lenis.scrollTo(position, {
            force: true,
            immediate: true
        });
        console.log('scrollToPosition', position);
    };

    const enterZone = (fromTop) => {
        state.status = 'IN_ZONE';
        lockStepChange();
        lenis.stop();

        if (fromTop) {
            scrollToPosition(state.zoneStart);
            state.step = 1;
            applyStep(1);
        } else {
            scrollToPosition(state.zoneEnd);
            state.step = CONFIG.TOTAL_STEPS;
            applyStep(CONFIG.TOTAL_STEPS);
        }
        console.log('enterZone', state.status, state.step);
    };

    const exitZone = (toTop, delta = 0) => {
        const offset = Math.abs(delta) > CONFIG.SCROLL_OFFSET ? Math.abs(delta) : CONFIG.SCROLL_OFFSET;
        const position = toTop ? state.zoneStart - offset : state.zoneEnd + offset;

        scrollToPosition(position);
        lenis.start();
        state.status = toTop ? 'UP' : 'DOWN';
        state.step = null;
        console.log('exitZone', state.status, state.step);
    };

    const exitZoneTouch = (toTop, delta = 0) => {
        const offset = Math.abs(delta) > CONFIG.SCROLL_OFFSET ? Math.abs(delta) : CONFIG.SCROLL_OFFSET;
        const position = toTop ? state.zoneStart - offset : state.zoneEnd + offset;

        lenis.scrollTo(position, {
            force: true,
            duration: .1,
            // immediate: true,
            onComplete: () => {
                lenis.start();
                state.status = toTop ? 'UP' : 'DOWN';
                state.step = null;
                console.log('exitZone', state.status, state.step);
            }
        });
    };

    const changeStep = (direction) => {
        lockStepChange();
        state.step += direction;
        applyStep(state.step);
        console.log('changeStep', state.status, state.step);
    };

    const checkInitialPosition = () => {
        const scrollY = lenis.scroll || window.scrollY;

        // Si on est dans la zone au chargement (refresh au milieu de la zone)
        if (scrollY >= state.zoneStart && scrollY <= state.zoneEnd) {
            enterZone(true);
        }
    };


    // ========================================
    // EVENT LISTENERS
    // ========================================

    lenis.on('scroll', ({ scroll, direction }) => {
        if (isTouching) return;

        // Entrée depuis le haut
        if (state.status === 'UP' && direction === 1 && scroll >= state.zoneStart && !lenis.isStopped) {
            enterZone(true);
        }

        // Entrée depuis le bas
        if (state.status === 'DOWN' && direction === -1 && scroll <= state.zoneEnd && !lenis.isStopped) {
            enterZone(false);
        }

        // Sécurité : maintenir la position si lenis est arrêté mais l'event scroll est toujours en cours
        if (lenis.isStopped && state.status === 'IN_ZONE') {
            if (state.step === 1 && direction === 1 && scroll >= state.zoneStart) {
                scrollToPosition(state.zoneStart);
            }
            if (state.step === CONFIG.TOTAL_STEPS && direction === -1 && scroll <= state.zoneEnd) {
                scrollToPosition(state.zoneEnd);
            }
        }
    });


    // ========================================
    // EVENT LISTENER: MOLETTE
    // ========================================

    const onWheel = (event) => {
        if (isTouching) return;

        if (!state.canChangeStep || !lenis.isStopped || state.status !== 'IN_ZONE') return;

        const delta = event.deltaY;
        const threshold = CONFIG.DELTA_THRESHOLD;

        // Sortie par le haut (depuis step 1)
        if (delta < -threshold && state.step === 1) {
            exitZone(true);
            return;
        }

        // Sortie par le bas (depuis dernière step)
        if (delta > threshold && state.step === CONFIG.TOTAL_STEPS) {
            exitZone(false);
            return;
        }

        // Changement d'étape vers le bas
        if (delta > threshold && state.step < CONFIG.TOTAL_STEPS) {
            changeStep(1);
            return;
        }

        // Changement d'étape vers le haut
        if (delta < -threshold && state.step > 1) {
            changeStep(-1);
        }
    };


    // ========================================
    // EVENT LISTENER: SWIPE TACTILE
    // ========================================

    let touchStartY = 0;
    let touchStartScrollY = 0;
    let touchStartState = null;
    let isTouching = false;

    stepWrapper.addEventListener('touchstart', (e) => {
        touchStartY = e.touches[0].clientY;
        touchStartScrollY = lenis.scroll || window.scrollY;
        touchStartState = state.status;
        isTouching = true;
    }, { passive: true });

    stepWrapper.addEventListener('touchend', (e) => {
        isTouching = false;

        if (
            !state.canChangeStep ||
            !lenis.isStopped ||
            state.status !== 'IN_ZONE' ||
            touchStartState !== 'IN_ZONE'
        ) return;

        const touchEndY = e.changedTouches[0].clientY;
        const delta = touchStartY - touchEndY;
        const threshold = CONFIG.DELTA_THRESHOLD;

        // Sortie par le haut (depuis step 1)
        if (delta < -threshold && state.step === 1) {
            exitZoneTouch(true, delta);
            return;
        }

        // Sortie par le bas (depuis dernière step)
        if (delta > threshold && state.step === CONFIG.TOTAL_STEPS) {
            exitZoneTouch(false, delta);
            return;
        }

        // Changement d'étape vers le bas
        if (delta > threshold && state.step < CONFIG.TOTAL_STEPS) {
            changeStep(1);
            return;
        }

        // Changement d'étape vers le haut
        if (delta < -threshold && state.step > 1) {
            changeStep(-1);
            return;
        }

    }, { passive: true });

    /*
    stepWrapper.addEventListener('touchmove', (e) => {
        if (!state.canChangeStep || !lenis.isStopped || state.status !== 'IN_ZONE') return;
        const touchEndY = e.changedTouches[0].clientY;
        const delta = touchStartY - touchEndY;
        const threshold = CONFIG.DELTA_THRESHOLD;

        // Sortie par le haut (depuis step 1)
        if (delta < -threshold && state.step === 1) {

            const position = touchStartScrollY + delta;
            const newPosition = position < touchStartScrollY ? position : touchStartScrollY;

            console.log('haut', delta, position, newPosition);

            lenis.scrollTo(newPosition, {
                force: true,
                immediate: true
            });
            return;
        }

        // Sortie par le bas (depuis dernière step)
        // if (delta > threshold && state.step === CONFIG.TOTAL_STEPS) {
        //     console.log('Sortie par le bas', delta);

        //     return;
        // }

    }, { passive: true });
    */


    // ========================================
    // EVENT LISTENER: RESIZE
    // ========================================

    window.addEventListener('resize', () => {
        calculatePositions();
    });


    // ========================================
    // INITIALISATION
    // ========================================

    // Calculer les positions au chargement
    calculatePositions();

    // Appliquer la première étape
    applyStep(1);

    // Vérifier si on est dans la zone au chargement (refresh)
    checkInitialPosition();

    // Écouter les événements de molette
    stepWrapper.addEventListener('wheel', onWheel, { passive: false });

    console.log('✅ Step scroll initialisé avec', state.TOTAL_STEPS, 'étapes (SANS ScrollTrigger)');
}