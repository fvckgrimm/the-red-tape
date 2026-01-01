async function getSystemInfo() {
    let platform = navigator.platform.toLowerCase();
    let arch = "x64";
    try {
        if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
            const data = await navigator.userAgentData.getHighEntropyValues(['architecture']);
            arch = (data.architecture === "x86" || data.architecture === "x86_64") ? "x64" : data.architecture;
        } else if (navigator.userAgent.includes("arm64") || navigator.userAgent.includes("aarch64")) {
            arch = "arm64";
        }
    } catch (e) { }
    let os = "linux";
    if (platform.includes("win")) os = "windows";
    if (platform.includes("mac") || platform.includes("darwin")) os = "mac";
    return { os, arch };
}

async function highlightBestAsset() {
    const { os, arch } = await getSystemInfo();
    const assets = Array.from(document.querySelectorAll('.Box-footer a, [data-test-selector="release-asset"] a, .content a[href*="releases/download"]'));
    let bestMatch = null;
    let highestScore = -1;

    document.querySelectorAll('.highlight-asset').forEach(el => {
        el.classList.remove('highlight-asset');
        el.innerHTML = el.innerHTML.replace(/⭐ BEST MATCH FOR YOUR SYSTEM: /g, "");
    });

    assets.forEach(asset => {
        const name = asset.innerText.toLowerCase().trim();
        let score = 0;
        if (name.includes("source code") || name.endsWith(".sha256") || name.endsWith(".asc") ||
            name.endsWith(".sig") || name.endsWith(".txt") || name.includes("checksum") ||
            name.includes("license") || name.includes("readme")) return;

        if (os === "linux") {
            if (name.includes("linux") || name.endsWith(".deb") || name.endsWith(".rpm") || name.endsWith(".appimage") || name.endsWith(".bin")) score += 200;
            if (name.includes("windows") || name.includes("win32") || name.includes("darwin") || name.includes("mac") || name.endsWith(".exe")) score -= 1000;
        } else if (os === "windows") {
            if (name.includes("win") || name.endsWith(".exe") || name.endsWith(".msi")) score += 200;
            if (name.includes("linux") || name.includes("darwin")) score -= 1000;
        } else if (os === "mac") {
            if (name.includes("mac") || name.includes("darwin") || name.endsWith(".dmg") || name.endsWith(".pkg")) score += 200;
            if (name.includes("linux") || name.includes("win")) score -= 1000;
        }

        const isX64 = name.includes("amd64") || name.includes("x86_64") || name.includes("x64");
        const isArm64 = name.includes("arm64") || name.includes("aarch64");
        if (arch === "x64") {
            if (isX64) score += 100;
            if (isArm64) score -= 500;
        } else if (arch === "arm64") {
            if (isArm64) score += 100;
            if (isX64) score -= 500;
        }

        if (name.endsWith(".appimage") || name.endsWith(".exe") || name.endsWith(".dmg")) score += 30;
        if (name.endsWith(".whl")) score -= 100;

        if (score > highestScore) {
            highestScore = score;
            bestMatch = asset;
        }
    });

    if (bestMatch && highestScore > 100) {
        bestMatch.classList.add('highlight-asset');
        if (!bestMatch.innerHTML.includes("BEST MATCH")) {
            bestMatch.innerHTML = `⭐ BEST MATCH FOR YOUR SYSTEM: ${bestMatch.innerHTML}`;
        }
        bestMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

function init() {
    const path = window.location.pathname;
    const pathSegments = path.split('/').filter(s => s.length > 0);

    const isRepoHomePage = pathSegments.length === 2;

    if (isRepoHomePage) {
        if (!document.getElementById('red-tape-btn')) {
            const releaseSidebar = document.querySelector('.BorderGrid-row:has(a[href$="/releases"])') || document.querySelector('a[href$="/releases"]');
            if (releaseSidebar) {
                const container = document.querySelector('.repository-content');
                if (container) {
                    const btn = document.createElement('a');
                    btn.id = 'red-tape-btn';
                    btn.className = 'troll-download-btn';
                    btn.innerText = "🚀 GET THE ACTUAL PROGRAM HERE";
                    btn.href = `${path.endsWith('/') ? path : path + '/'}releases/latest`;
                    container.prepend(btn);
                }
            }
        }
    } else {
        const oldBtn = document.getElementById('red-tape-btn');
        if (oldBtn) oldBtn.remove();
    }

    if (path.includes('/releases')) {
        highlightBestAsset();
    }
}

let debounceTimer = null;
const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(init, 250);
});
observer.observe(document.body, { childList: true, subtree: true });
init();
