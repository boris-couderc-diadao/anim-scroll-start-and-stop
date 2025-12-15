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
        DELTA_THRESHOLD: 20,
        STEP_DELAY: 1000,
        SCROLL_OFFSET: 5
    };

    // ========================================
    // STATE
    // ========================================

    const state = {
        status: 'UP', // UP | DOWN | PRE_UP | PRE_DOWN | IN_ZONE
        step: null,
        canChangeStep: true,
        zoneStart: 0,
        zoneEnd: 0,
        stepHeight: 0,
        stepStartStep2: 0 // Position de départ de la step 2
    };

    // ========================================
    // HELPER FUNCTIONS
    // ========================================

    const calculatePositions = () => {
        const rect = stepSection.getBoundingClientRect();
        const scrollY = lenis.scroll || window.scrollY;

        state.zoneStart = rect.top + scrollY;
        state.stepHeight = stepWrapper.offsetHeight || window.innerHeight;
        state.stepStartStep2 = state.zoneStart + state.stepHeight; // Position du début de la step 2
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
    };

    const preEnterZone = (fromTop) => {
        state.status = 'PRE_UP';
        console.log('-----> preEnterZone STATE : ', state);

        lockStepChange();
        lenis.stop();

        setTimeout(() => {
            lenis.start();
        }, CONFIG.STEP_DELAY);

        if (fromTop) {
            scrollToPosition(state.zoneStart);
            state.step = 1;
            applyStep(1);
        } else {
            scrollToPosition(state.zoneEnd);
            state.step = CONFIG.TOTAL_STEPS;
            applyStep(CONFIG.TOTAL_STEPS);
        }
    };


    const enterZone = (fromTop) => {
        state.status = 'IN_ZONE';
        console.log('-----> enterZone STATE : ', state);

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
    };

    const enterZone2 = (fromTop) => {
        state.status = 'IN_ZONE';
        console.log('-----> enterZone2 STATE : ', state);

        lockStepChange();
        lenis.stop();

        if (fromTop) {
            scrollToPosition(state.zoneStart);
            state.step = 2;
            applyStep(2);
        } else {
            scrollToPosition(state.zoneEnd);
            state.step = CONFIG.TOTAL_STEPS;
            applyStep(CONFIG.TOTAL_STEPS);
        }
    };


    const exitZone = (toTop) => {
        const position = toTop ? state.zoneStart - CONFIG.SCROLL_OFFSET : state.zoneEnd + CONFIG.SCROLL_OFFSET;
        scrollToPosition(position);
        lenis.start();
        state.status = toTop ? 'UP' : 'DOWN';
        console.log('-----> STATE : ', state);
        state.step = null;
    };

    const preExitZone = (toTop) => {
        lenis.start();
        state.status = toTop ? 'PRE_UP' : 'PRE_DOWN';
        console.log('-----> STATE : ', state);
    };

    const changeStep = (direction) => {
        lockStepChange();
        state.step += direction;
        applyStep(state.step);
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

        console.log('s -', state.status, state.canChangeStep, scroll);

        if (!state.canChangeStep) return;

        // Entrée depuis le haut slide 1
        if (state.status === 'UP' && direction === 1 && scroll >= state.zoneStart && !lenis.isStopped) {
            preEnterZone(true);
        }

        // Entrée depuis le haut - on entre au niveau de la step 2
        // if (state.status === 'PRE_UP' && direction === 1 && scroll >= state.stepStartStep2 && !lenis.isStopped) {

        //     console.log('///////....... PRE_UP > IN_ZONE');

        //     enterZone(true);
        // }

        // Entrée depuis le haut - on entre au niveau de la step 2
        /*
        if (state.status === 'PRE_UP' && direction === -1 && scroll <= state.stepStartStep) {

            console.log('///////....... PRE_UP > UP');

            state.status = 'UP';
        }
        */

        // Entrée depuis le bas
        if (state.status === 'DOWN' && direction === -1 && scroll <= state.zoneEnd && !lenis.isStopped) {
            enterZone(false);
        }

        // Sécurité : maintenir la position si lenis est arrêté mais l'event scroll est toujours en cours
        // if (lenis.isStopped && state.status === 'IN_ZONE') {
        //     console.log('.... SECURITY');

        //     if (state.step === 1 && direction === 1 && scroll >= state.zoneStart) {
        //         scrollToPosition(state.zoneStart);
        //     }
        //     if (state.step === CONFIG.TOTAL_STEPS && direction === -1 && scroll <= state.zoneEnd) {
        //         scrollToPosition(state.zoneEnd);
        //     }
        // }
    });

    // ========================================
    // EVENT LISTENER: MOLETTE
    // ========================================

    const onWheel = (event) => {

        return;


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

    stepWrapper.addEventListener('touchstart', (e) => {
        touchStartY = e.touches[0].clientY;
    }, { passive: true });

    stepWrapper.addEventListener('touchend', (e) => {
        const touchEndY = e.changedTouches[0].clientY;
        const deltaY = touchStartY - touchEndY;

        return;

        if (!state.canChangeStep) return;

        if (
            state.canChangeStep &&
            state.status === 'PRE_UP'
        ) {

            if (Math.abs(deltaY) > 20) {

                if (deltaY > 0) {
                    console.log('---------> swipe', state.status);
                    enterZone2(true);
                } else {
                    // changeStep(-1);
                }

            }

            return;
        }


        if (
            !state.canChangeStep ||
            !lenis.isStopped ||
            state.status !== 'IN_ZONE'
        ) return;


        // Seuil de swipe minimum (50px)
        if (Math.abs(deltaY) > 20) {

            // Swipe vers le bas (scroll down)

            if (deltaY > 0) {
                if (state.step === CONFIG.TOTAL_STEPS) {
                    exitZone(false);
                } else {
                    changeStep(1);
                }
            }

            // Swipe vers le haut (scroll up)
            else {
                console.log('---------> swipe vers le haut', state.step);

                // Pre sortie par le haut (depuis step 2)
                if (state.step === 2) {

                    console.log('---------> ici');

                    changeStep(-1);
                    preExitZone(true);
                    return;
                }


                if (state.step === 1) {
                    exitZone(true);
                } else {
                    changeStep(-1);
                }
            }
        }
    }, { passive: true });


    // ========================================
    // EVENT LISTENER: RESIZE
    // ========================================

    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            calculatePositions();
            // Repositionner si on est dans la zone
            if (state.status === 'IN_ZONE') {
                const targetPosition = state.zoneStart + (state.step - 1) * state.stepHeight;
                scrollToPosition(targetPosition);
            }
        }, 150);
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

    console.log('✅ Step scroll initialisé avec', CONFIG.TOTAL_STEPS, 'étapes (SANS ScrollTrigger)');
}