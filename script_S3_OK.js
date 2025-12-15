// ============================================================================
// INITIALISATION LENIS
// ============================================================================

// Variables pour le contrôle du scroll
let scrollLocked = false;
let lockedScrollPosition = 0;

// Créer l'instance Lenis pour le smooth scroll avec virtualScroll
const lenis = new Lenis({
    smoothWheel: true,
});

// Animation frame pour Lenis
function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
}
requestAnimationFrame(raf);


// ============================================================================
// STEP SCROLL LOGIC - SANS SCROLLTRIGGER
// ============================================================================

const stepSection = document.querySelector('.step-section');
const stepWrapper = document.querySelector('.step-wrapper');

if (stepSection && stepWrapper) {

    // Configuration
    const totalSteps = 4; // Nombre d'étapes
    let currentStep = 0;

    // Positions calculées
    let zoneStart = 0; // Position Y du début de la zone
    let zoneEnd = 0; // Position Y de la fin de la zone
    let stepHeight = 0; // Hauteur d'une étape

    // ========================================
    // CALCUL DES POSITIONS
    // ========================================

    const calculatePositions = () => {
        const rect = stepSection.getBoundingClientRect();
        const scrollY = lenis.scroll || window.scrollY;

        // Position absolue du début de la section
        zoneStart = rect.top + scrollY;

        // Hauteur nécessaire pour toutes les étapes
        const wrapperHeight = stepWrapper.offsetHeight || window.innerHeight;
        stepHeight = wrapperHeight;

        // Position de fin = début + hauteur d'une étape * (nombre d'étapes - 1)
        zoneEnd = zoneStart + (stepHeight * (totalSteps - 1));

        console.log('📐 Positions calculées:', {
            zoneStart,
            zoneEnd,
            stepHeight,
            totalHeight: zoneEnd - zoneStart
        });
    };

    // ========================================
    // FONCTIONS UTILITAIRES
    // ========================================

    // Appliquer une étape (ajouter la classe CSS)
    const applyStep = (step) => {
        const clamped = Math.min(Math.max(step, 1), totalSteps);

        // Retirer toutes les classes active-step--*
        for (let i = 1; i <= totalSteps; i++) {
            stepSection.classList.remove(`active-step--${i}`);
        }

        // Ajouter la classe de l'étape active
        stepSection.classList.add(`active-step--${clamped}`);
        currentStep = clamped;

        console.log(`📍 Étape active: ${currentStep}/${totalSteps}`);
    };


    // ========================================
    // EVENT LISTENER: SCROLL LENIS
    // ========================================

    let status = 'UP'; // UP | DOWN | IN_ZONE
    let step = null;
    let canChangeStep = true;
    const stepChangeDelay = 1000; // Délai en ms entre chaque changement d'étape

    // Fonction pour bloquer temporairement les changements d'étape
    const lockStepChange = () => {
        canChangeStep = false;
        setTimeout(() => {
            canChangeStep = true;
        }, stepChangeDelay);
    };

    const log = (message) => {
        // console.log(message);
    }

    lenis.on('scroll', ({ scroll, direction }) => {
        log('---', status, direction, scroll >= zoneStart, lenis.isStopped);

        // ENTRÉE DANS LA ZONE, depuis le haut, on arrête Lenis
        if (status === 'UP' && direction === 1 && scroll >= zoneStart && !lenis.isStopped) {
            log('X Lenis STOP - step 1 (entrée par le HAUT)', zoneStart);
            status = 'IN_ZONE';
            lockStepChange();
            lenis.stop();
            // On met le scroll à la position de début de la zone
            lenis.scrollTo(zoneStart, {
                force: true,
                immediate: true,
            })
            step = 1;
            applyStep(1);
        }

        // ENTRÉE DANS LA ZONE, depuis le bas, on arrête Lenis
        if (status === 'DOWN' && direction === -1 && scroll <= zoneEnd && !lenis.isStopped) {
            log('X Lenis STOP - step 4 (entrée par le BAS)', zoneEnd);
            status = 'IN_ZONE';
            lockStepChange();
            lenis.stop();
            // On met le scroll à la position de fin de la zone
            lenis.scrollTo(zoneEnd, {
                force: true,
                immediate: true,
            })
            step = totalSteps;
            applyStep(totalSteps);
        }

        // SECURITE: Si l'event de scroll est re déclenché depuis le haut, même si lenis est arrêté
        if (lenis.isStopped && status === 'IN_ZONE' && step === 1 && direction === 1 && scroll >= zoneStart) {
            log('X Lenis START - step 1 (entrée par le HAUT)', zoneStart);
            lenis.scrollTo(zoneStart, {
                force: true,
                immediate: true,
            })
        }

        // SECURITE: Si l'event de scroll est re déclenché depuis le bas, même si lenis est arrêté
        if (lenis.isStopped && status === 'IN_ZONE' && step === totalSteps && direction === -1 && scroll <= zoneEnd) {
            log('X Lenis START - step 4 (entrée par le BAS)', zoneEnd);
            lenis.scrollTo(zoneEnd, {
                force: true,
                immediate: true,
            })
        }

    });

    // ========================================
    // EVENT LISTENER: MOLETTE
    // ========================================


    const onWheel = (event) => {
        // SORTIE PAR LE HAUT (depuis step 1)
        if (status === 'IN_ZONE' && event.deltaY < -20 && lenis.isStopped && step === 1 && canChangeStep) {
            log('> Lenis START - Sortie par le HAUT');
            lenis.scrollTo(zoneStart - 5, {
                force: true,
                immediate: true,
            })
            lenis.start();
            status = 'UP';
            step = null;
        }

        // SORTIE PAR LE BAS (depuis step 4)
        if (status === 'IN_ZONE' && event.deltaY > 20 && lenis.isStopped && step === totalSteps && canChangeStep) {
            log('> Lenis START - Sortie par le BAS', zoneEnd);
            lenis.scrollTo(zoneEnd + 5, {
                force: true,
                immediate: true,
            })
            lenis.start();
            status = 'DOWN';
            step = null;
        }

        // CHANGEMENT D'ÉTAPE - SCROLL VERS LE BAS
        if (status === 'IN_ZONE' && event.deltaY > 20 && step < totalSteps && canChangeStep) {
            log(`step ${step} - scroll vers le bas`);
            lockStepChange();
            step++;
            applyStep(step);
        }

        // CHANGEMENT D'ÉTAPE - SCROLL VERS LE HAUT
        if (status === 'IN_ZONE' && event.deltaY < -20 && step > 1 && canChangeStep) {
            log(`step ${step} - scroll vers le haut`);
            lockStepChange();
            step--;
            applyStep(step);
        }
    };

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

    // Écouter les événements de molette
    stepWrapper.addEventListener('wheel', onWheel, { passive: false });

    // console.log('✅ Step scroll initialisé avec', totalSteps, 'étapes (SANS ScrollTrigger)');
}