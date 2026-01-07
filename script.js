/* ========================
   script.js - 交互逻辑核心
   ======================== */

const lerp = (start, end, factor) => start + (end - start) * factor;

// --- 0. 自动设置导航栏高亮 ---
const setActiveNav = () => {
    const path = window.location.pathname;
    const page = path.split("/").pop() || 'index.html'; // 获取文件名
    
    // 映射关系
    const navMap = {
        'index.html': 'HOME',
        'about.html': 'ABOUT',
        'collection.html': 'GOODS',
        'lookbook.html': 'LOOKS'
    };
    
    // 查找对应文本的导航项并激活
    const items = document.querySelectorAll('.nav-item');
    items.forEach(item => {
        item.classList.remove('active');
        if (item.innerText === navMap[page]) {
            item.classList.add('active');
        }
    });
};

// --- 1. 光标逻辑 (全局) ---
const initCursor = () => {
    document.body.classList.add('custom-cursor-enabled');
    if (window.matchMedia("(max-width: 768px)").matches) return;
    
    const dot = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    if (!dot || !ring) return;

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let rx = mx, ry = my;
    document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
    
    const render = () => {
        rx = lerp(rx, mx, 0.15); ry = lerp(ry, my, 0.15);
        dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
        ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
        requestAnimationFrame(render);
    };
    render();
    
    const bindHover = () => {
        document.addEventListener('mouseover', (e) => {
            if(e.target.closest('a, .hover-trigger, .nav-item, .col-pane')) {
                document.body.classList.add('hovering');
            } else {
                document.body.classList.remove('hovering');
            }
        });
    };
    bindHover();
};

// --- 2. 图片流生成 (Collection & Lookbook) ---
const generateGallery = () => {
    // A. 处理 GOODS (Collection) 页面
    const fisheyeContainer = document.getElementById('gallery-fisheye');
    const motionContainer = document.getElementById('gallery-motion');
    
    if (fisheyeContainer && motionContainer) {
        const collectionCount = 12; 
        for (let i = 1; i <= collectionCount; i++) {
            const num = i < 10 ? '0' + i : i;
            // Left Pane
            const imgLeft = document.createElement('img');
            imgLeft.src = `assets/images/collection/fish-eye/${num}.jpg`;
            imgLeft.onerror = function() { this.style.display = 'none'; };
            fisheyeContainer.appendChild(imgLeft);
            // Right Pane
            const imgRight = document.createElement('img');
            imgRight.src = `assets/images/collection/motion/${num}.jpg`;
            imgRight.onerror = function() { this.style.display = 'none'; };
            motionContainer.appendChild(imgRight);
        }
    }

    // B. 处理 LOOKS (Lookbook) 页面
    const lookbookContainer = document.getElementById('page-lookbook');
    if (lookbookContainer) {
        const distortedCount = 6;
        const flashCount = 6;

        const createLook = (path, name) => {
            const div = document.createElement('div');
            div.className = 'drag-item loading hover-trigger';
            const top = Math.random() * 50 + 10; 
            const left = Math.random() * 60 + 10;
            const rotate = Math.random() * 30 - 15;
            div.style.top = top + '%';
            div.style.left = left + '%';
            div.style.transform = `rotate(${rotate}deg)`;
            
            const img = document.createElement('img');
            img.src = path;
            img.alt = name;
            img.onload = () => div.classList.remove('loading');
            img.classList.add('loaded');
            img.onerror = () => div.remove();
            
            div.appendChild(img);
            lookbookContainer.appendChild(div);
        };

        for (let i = 1; i <= distortedCount; i++) {
            const num = i < 10 ? '0' + i : i;
            createLook(`assets/images/lookbook/distorted/${num}.jpg`, `Distorted ${num}`);
        }
        for (let i = 1; i <= flashCount; i++) {
            const num = i < 10 ? '0' + i : i;
            createLook(`assets/images/lookbook/flash/${num}.jpg`, `Flash ${num}`);
        }
    }
};

// --- 3. 跑马灯 (Index) ---
const initMarquee = () => {
    const track = document.querySelector('.marquee-track');
    if(!track) return; // 不在首页则退出
    
    const content = track.innerHTML;
    track.innerHTML = content.repeat(4); 
    let pos = 0;
    let speed = 2;
    
    document.addEventListener('mousemove', e => {
        const center = window.innerWidth / 2;
        speed = (e.clientX - center) * 0.05; 
    });
    
    const animate = () => {
        pos -= speed;
        if (pos <= -track.offsetWidth / 4) pos = 0;
        if (pos > 0) pos = -track.offsetWidth / 4;
        track.style.transform = `translateX(${pos}px)`;
        requestAnimationFrame(animate);
    };
    animate();
};

// --- 4. 乱码特效 (About) ---
const initGlitch = () => {
    const el = document.querySelector('.scramble-text');
    if(!el) return; // 不在关于页则退出
    
    const chars = '!<>-_\\/[]{}—=+*^?#';
    const originalText = el.getAttribute('data-text');
    el.onmouseenter = () => {
        let interval = setInterval(() => {
            el.innerText = originalText.split('').map((char) => {
                if(char === ' ') return ' ';
                return Math.random() > 0.5 ? chars[Math.floor(Math.random() * chars.length)] : char;
            }).join('');
        }, 50);
        el.onmouseleave = () => {
            clearInterval(interval);
            el.innerText = originalText;
        };
    };
};

// --- 5. 拖拽逻辑 (Lookbook) ---
const initDrag = () => {
    // 只有存在 drag-item 的页面才需要监听 (实际上全局监听也没事，但为了性能)
    // 这里我们保持全局监听，但只对 drag-item 生效
    let zIndex = 100;
    let currentDrag = null;
    let startX, startY;

    document.addEventListener('mousedown', (e) => {
        const target = e.target.closest('.drag-item');
        if (!target) return;
        currentDrag = target;
        currentDrag.style.zIndex = ++zIndex;
        const clientX = e.pageX;
        const clientY = e.pageY;
        startX = clientX - currentDrag.offsetLeft;
        startY = clientY - currentDrag.offsetTop;
        document.body.classList.add('hovering');
    });

    document.addEventListener('touchstart', (e) => {
        const target = e.target.closest('.drag-item');
        if (!target) return;
        currentDrag = target;
        currentDrag.style.zIndex = ++zIndex;
        const clientX = e.touches[0].pageX;
        const clientY = e.touches[0].pageY;
        startX = clientX - currentDrag.offsetLeft;
        startY = clientY - currentDrag.offsetTop;
    });

    const move = (e) => {
        if(!currentDrag) return;
        e.preventDefault();
        const clientX = e.pageX || e.touches[0].pageX;
        const clientY = e.pageY || e.touches[0].pageY;
        currentDrag.style.left = (clientX - startX) + 'px';
        currentDrag.style.top = (clientY - startY) + 'px';
    };

    const end = () => { 
        currentDrag = null; 
        document.body.classList.remove('hovering'); 
    };

    window.addEventListener('mousemove', move);
    window.addEventListener('touchmove', move);
    window.addEventListener('mouseup', end);
    window.addEventListener('touchend', end);
};

// --- 6. 移动端手风琴 (Collection) ---
const initMobileSplit = () => {
    if (!window.matchMedia("(max-width: 768px)").matches) return;
    const container = document.getElementById('split-screen-container');
    if (!container) return; // 不在Collection页则退出

    const leftPane = document.getElementById('pane-left');
    const rightPane = document.getElementById('pane-right');

    const activateLeft = () => {
        container.classList.remove('active-right');
        container.classList.add('active-left');
    };

    const activateRight = () => {
        container.classList.remove('active-left');
        container.classList.add('active-right');
    };

    leftPane.addEventListener('touchstart', activateLeft, {passive: true});
    rightPane.addEventListener('touchstart', activateRight, {passive: true});
    leftPane.addEventListener('click', activateLeft);
    rightPane.addEventListener('click', activateRight);
};

// --- 初始化 ---
document.addEventListener('DOMContentLoaded', () => {
    setActiveNav();     // 设置当前页导航高亮
    generateGallery();  // 生成图片 (内部有判断)
    initCursor();       // 光标
    initMarquee();      // 首页跑马灯
    initGlitch();       // 关于页乱码
    initDrag();         // Lookbook拖拽
    initMobileSplit();  // Collection手风琴
    
    console.log("SYSTEM READY /// PIONEER v2.0 (Split Architecture)");
});