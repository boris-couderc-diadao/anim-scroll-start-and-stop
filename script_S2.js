// ============================================================================
// INITIALISATION LENIS
// ============================================================================

// Créer l'instance Lenis pour le smooth scroll
const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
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
    let currentStep = 1;
    let busy = true; // Bloque les interactions au démarrage
    const busyTime = 2000; // Temps de blocage entre chaque changement (ms)
    let isOut = true; // True = on est sorti de la zone
    let isInZone = false; // True = on est dans la zone step-scroll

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

    // Débloquer les interactions
    const release = () => {
        busy = false;
        console.log('🔓 Interactions débloquées');
    };

    // Vérifier si on est dans la zone
    const checkIfInZone = () => {
        const scrollY = lenis.scroll || window.scrollY;
        const viewportHeight = window.innerHeight;
        const scrollTop = scrollY; // Position du haut du viewport
        const scrollBottom = scrollY + viewportHeight; // Position du bas du viewport

        // On est dans la zone si le haut du viewport a dépassé le début de la section
        // et n'a pas encore dépassé la fin
        return scrollTop >= zoneStart && scrollTop <= zoneEnd;
    };

    // Calculer quelle étape devrait être active selon la position de scroll
    const calculateCurrentStep = () => {
        const scrollY = lenis.scroll || window.scrollY;
        const scrollInZone = scrollY - zoneStart; // Position relative dans la zone
        const step = Math.floor(scrollInZone / stepHeight) + 1;
        return Math.min(Math.max(step, 1), totalSteps);
    };

    // Scroller vers une étape spécifique
    const moveToStep = (step, immediate = false) => {
        if (step === currentStep) return;

        applyStep(step);

        // Calculer la position de scroll pour cette étape
        const targetScroll = zoneStart + ((step - 1) * stepHeight);

        if (immediate) {
            lenis.scrollTo(targetScroll, {
                immediate: true,
                force: true
            });
        }
    };

    // Gérer la sortie de la zone (haut ou bas)
    const scrollToEdge = (edge) => {
        console.log(`🚪 Sortie par ${edge === 'end' ? 'le BAS' : 'le HAUT'}`);

        busy = true;

        // Calculer la position cible
        let targetScroll;
        if (edge === 'end') {
            // Sortir par le bas : scroll après la zone
            targetScroll = zoneEnd + 100;
        } else {
            // Sortir par le haut : scroll avant la zone
            targetScroll = zoneStart - 100;
        }

        // Scroll instantané vers la sortie
        lenis.scrollTo(targetScroll, {
            immediate: true,
            force: true,
            duration: 0
        });

        // Après un délai, réactiver Lenis et marquer comme sorti
        setTimeout(() => {
            isOut = true;
            lenis.start();
            busy = false;
            console.log('✅ Lenis redémarré, zone quittée');
        }, busyTime);
    };

    // Gérer le changement d'étape (direction: 1 = bas, -1 = haut)
    const handleSlideChange = (direction) => {
        if (busy || !isInZone) return false;

        console.log(`🔄 Changement demandé: direction ${direction > 0 ? 'BAS' : 'HAUT'}`);

        // ========================================
        // SORTIE PAR LE BAS (END)
        // ========================================

        // Avant-dernière étape: passer à la dernière et préparer la sortie
        if (direction > 0 && currentStep === totalSteps - 1) {
            moveToStep(currentStep + direction);
            scrollToEdge('end');
            return;
        }

        // Dernière étape: sortir directement
        if (direction > 0 && currentStep === totalSteps) {
            scrollToEdge('end');
            return;
        }

        // ========================================
        // SORTIE PAR LE HAUT (START)
        // ========================================

        // Deuxième étape: revenir à la première et préparer la sortie
        if (direction < 0 && currentStep === 2) {
            moveToStep(currentStep + direction);
            scrollToEdge('start');
            return;
        }

        // Première étape: sortir directement
        if (direction < 0 && currentStep === 1) {
            scrollToEdge('start');
            return;
        }

        // ========================================
        // CHANGEMENT NORMAL D'ÉTAPE
        // ========================================

        busy = true;
        setTimeout(release, busyTime);
        moveToStep(currentStep + direction);

        return true;
    };

    // ========================================
    // EVENT LISTENER: SCROLL LENIS
    // ========================================

    lenis.on('scroll', ({ scroll }) => {
        const wasInZone = isInZone;
        isInZone = checkIfInZone();

        // Entrée dans la zone
        if (!wasInZone && isInZone) {
            console.log('🟢 ENTRÉE dans la zone step-scroll');

            // Stopper Lenis
            lenis.stop();

            // Bloquer temporairement les interactions
            busy = true;
            isOut = false;

            // Calculer l'étape actuelle
            const newStep = calculateCurrentStep();
            applyStep(newStep);

            setTimeout(release, busyTime);
        }

        // Sortie de la zone
        if (wasInZone && !isInZone) {
            console.log('🔴 SORTIE de la zone step-scroll');

            // Si Lenis n'est pas déjà démarré, le démarrer
            if (!isOut) {
                lenis.start();
                isOut = true;
            }
            busy = true;
        }
    });

    // ========================================
    // EVENT LISTENER: MOLETTE
    // ========================================

    const deltaMin = 20; // Seuil minimum de déplacement de la molette

    const onWheel = (event) => {
        // Si on est sorti de la zone, ne rien faire
        if (isOut || !isInZone) return;

        // Si busy, ne rien faire
        if (busy) return;

        // Vérifier que le mouvement de molette est suffisant
        if (Math.abs(event.deltaY) < deltaMin) return;

        // Empêcher le scroll natif
        event.preventDefault();

        // Déterminer la direction (1 = bas, -1 = haut)
        const dir = event.deltaY > 0 ? 1 : -1;

        // Gérer le changement d'étape
        handleSlideChange(dir);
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

    console.log('✅ Step scroll initialisé avec', totalSteps, 'étapes (SANS ScrollTrigger)');
}