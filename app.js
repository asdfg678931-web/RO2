// 로컬(file://) 환경에서도 작동하도록 ES Module import를 제거하고 전역 firebase 객체를 사용합니다.

// 여기에 본인의 firebaseConfig를 붙여넣으세요!
const firebaseConfig = {
  apiKey: "AIzaSyBz9TpIQOLBVQqR1Xa-S3rkgmgdBKfCVss",
  authDomain: "robot-portfolio.firebaseapp.com",
  projectId: "robot-portfolio",
  storageBucket: "robot-portfolio.firebasestorage.app",
  messagingSenderId: "487599896937",
  appId: "1:487599896937:web:8c43c139cd4bf74efa25f8",
  measurementId: "G-0DC2TZ5YBJ"
};

let db = null;
try {
    // CDN에서 로드된 전역 firebase 객체를 사용해 초기화합니다.
    if (typeof firebase !== 'undefined') {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
    }
} catch (error) {
    console.error("Firebase 초기화 에러: 설정값을 확인해주세요.", error);
}

document.addEventListener('DOMContentLoaded', () => {
    // Typing Effect for Hero Title
    const typingText = document.getElementById('typewriter');
    if (typingText) {
        const text = "Robotics";
        let i = 0;
        typingText.textContent = '';
        setTimeout(() => {
            const typingInterval = setInterval(() => {
                if (i < text.length) {
                    typingText.textContent += text.charAt(i);
                    i++;
                } else {
                    clearInterval(typingInterval);
                }
            }, 150);
        }, 800);
    }

    // Toast Notification System
    const toastContainer = document.getElementById('toast-container');
    function showToast(message, isError = false) {
        if (!toastContainer) return;
        const toast = document.createElement('div');
        toast.className = `toast ${isError ? 'error' : ''}`;
        toast.innerHTML = `
            <span>${isError ? '⚠️' : '✅'}</span>
            <span>${message}</span>
        `;
        toastContainer.appendChild(toast);
        
        toast.offsetHeight; // 렌더링 강제 업데이트 (애니메이션 발동)
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentNode) toast.remove();
            }, 400);
        }, 3000);
    }

    // Hamburger Menu
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');
    const links = document.querySelectorAll('.nav-links li a');

    function toggleMenu() {
        const isExpanded = hamburger.getAttribute('aria-expanded') === 'true';
        hamburger.setAttribute('aria-expanded', !isExpanded);
        hamburger.classList.toggle('active');
        navLinks.classList.toggle('active');
    }

    hamburger.addEventListener('click', toggleMenu);
    
    // Keyboard accessibility for hamburger
    hamburger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleMenu();
        }
    });

    links.forEach(link => {
        link.addEventListener('click', () => {
            hamburger.setAttribute('aria-expanded', 'false');
            hamburger.classList.remove('active');
            navLinks.classList.remove('active');
        });
    });

    // Scroll Animations using Intersection Observer
    const observerOptions = {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    document.querySelectorAll('.fade-in-up, .slide-in-left, .slide-in-right, .fade-in').forEach(el => {
        observer.observe(el);
    });

    // Scroll Spy for Active Navigation Links
    const sections = document.querySelectorAll('section');
    const navItems = document.querySelectorAll('.nav-item');

    window.addEventListener('scroll', () => {
        let current = '';
        const scrollY = window.pageYOffset;

        // Navbar style update
        const navbar = document.querySelector('.navbar');
        if (scrollY > 50) {
            navbar.style.background = 'rgba(5, 5, 10, 0.95)';
            navbar.style.boxShadow = '0 4px 30px rgba(0, 0, 0, 0.5)';
        } else {
            navbar.style.background = 'rgba(5, 5, 10, 0.85)';
            navbar.style.boxShadow = 'none';
        }

        // Active section logic
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (scrollY >= (sectionTop - 150)) {
                current = section.getAttribute('id');
            }
        });

        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.getAttribute('href').includes(current) && current !== '') {
                item.classList.add('active');
            }
        });
    });

    // Community Board Logic (Firebase V8 Compat)
    const postForm = document.getElementById('post-form');
    const postsContainer = document.getElementById('posts-container');
    const deleteModal = document.getElementById('delete-modal');
    
    // 현재 페이지에 게시판이 없으면 로직을 건너뜁니다. (index.html 오류 방지)
    if (!postForm || !postsContainer || !deleteModal) return;

    const confirmDeleteBtn = document.getElementById('confirm-delete');
    const cancelDeleteBtn = document.getElementById('cancel-delete');
    const closeBtn = document.querySelector('.close-btn');
    const deleteError = document.getElementById('delete-error');
    const deletePasswordInput = document.getElementById('delete-password');

    // Simple SHA-256 Hash Function for password security (with fallback)
    async function hashPassword(password) {
        try {
            if (window.crypto && window.crypto.subtle) {
                const msgBuffer = new TextEncoder().encode(password);
                const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
                const hashArray = Array.from(new Uint8Array(hashBuffer));
                return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
            }
        } catch(e) {
            console.warn("SubtleCrypto not available, using fallback.");
        }
        return password; // Fallback for file:// environments without crypto
    }

    // Escape HTML to prevent XSS
    function escapeHTML(str) {
        if (!str) return '';
        return str.toString().replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag])
        );
    }

    // Delete Modal Logic
    function openDeleteModal(id, hash, raw) {
        const idInput = document.getElementById('delete-post-id');
        idInput.value = id;
        idInput.dataset.hash = hash || '';
        idInput.dataset.raw = raw || '';
        deletePasswordInput.value = '';
        deleteError.style.display = 'none';
        deleteModal.classList.add('active');
        deletePasswordInput.focus();
    }

    function closeDeleteModal() {
        deleteModal.classList.remove('active');
        document.getElementById('delete-post-id').value = '';
        deletePasswordInput.value = '';
    }

    closeBtn.addEventListener('click', (e) => { e.preventDefault(); closeDeleteModal(); });
    cancelDeleteBtn.addEventListener('click', (e) => { e.preventDefault(); closeDeleteModal(); });
    
    deleteModal.addEventListener('click', (e) => {
        if (e.target === deleteModal) closeDeleteModal();
    });

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && deleteModal.classList.contains('active')) {
            closeDeleteModal();
        }
    });

    // Enter 키로 삭제 확인
    deletePasswordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            confirmDeleteBtn.click();
        }
    });

    // If Firebase is not configured, show warning
    if (!db) {
        postsContainer.innerHTML = '<p style="color: var(--danger-color); text-align: center;">Firebase 설정(API Key 등)이 누락되었거나 연결 오류입니다. app.js 상단의 firebaseConfig를 확인해주세요.</p>';
        return;
    }

    // 1. 실시간 데이터 가져오기 (onSnapshot)
    let currentPosts = [];

    db.collection("posts").orderBy("createdAt", "desc").onSnapshot((snapshot) => {
        postsContainer.innerHTML = '';
        currentPosts = [];
        
        if (snapshot.empty) {
            postsContainer.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 2rem 0;">아직 작성된 게시글이 없습니다. 첫 글을 남겨보세요!</p>';
            return;
        }

        snapshot.forEach((docSnap) => {
            const post = { id: docSnap.id, ...docSnap.data() };
            currentPosts.push(post);
            
            // 날짜 포맷 변환 (요청사항: 2026. 05. 18 11:42 형태)
            let dateStr = "";
            const formatTime = (dateObj) => {
                const pad = (n) => n.toString().padStart(2, '0');
                return `${dateObj.getFullYear()}. ${pad(dateObj.getMonth() + 1)}. ${pad(dateObj.getDate())} ${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
            };
            
            if (post.createdAt && post.createdAt.toDate) {
                dateStr = formatTime(post.createdAt.toDate());
            } else {
                dateStr = formatTime(new Date()); // Fallback
            }

            const postEl = document.createElement('div');
            postEl.className = 'post-item';
            postEl.setAttribute('tabindex', '0');
            postEl.innerHTML = `
                <div class="post-header">
                    <span class="post-author">${escapeHTML(post.author)}</span>
                    <span class="post-date">${dateStr}</span>
                </div>
                <div class="post-content">${escapeHTML(post.content)}</div>
                <button class="btn-delete-small" data-id="${post.id}" data-hash="${escapeHTML(post.passwordHash || '')}" data-raw="${escapeHTML(post.rawPassword || '')}" tabindex="0">삭제하기</button>
            `;
            postsContainer.appendChild(postEl);
        });

        // 삭제 버튼 이벤트 연결
        document.querySelectorAll('.btn-delete-small').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                // e.target 대신 btn.getAttribute를 사용하여 정확한 데이터 확보
                openDeleteModal(
                    btn.getAttribute('data-id'),
                    btn.getAttribute('data-hash'),
                    btn.getAttribute('data-raw')
                );
            });
        });
    });

    // 2. 글 쓰기 (addDoc)
    postForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const author = document.getElementById('post-author').value.trim();
        const password = document.getElementById('post-password').value.trim();
        const content = document.getElementById('post-content').value.trim();

        if (!author || !password || !content) {
            showToast("모든 항목을 입력해 주세요.", true);
            return;
        }

        const hashedPassword = await hashPassword(password);
        
        try {
            await db.collection("posts").add({
                author,
                passwordHash: hashedPassword,
                rawPassword: password, // 안전을 위한 평문 백업 (로컬 file:// 오류 방지)
                content,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            postForm.reset();
            
            showToast("게시글이 성공적으로 등록되었습니다.");

        } catch (error) {
            console.error("Error adding document: ", error);
            showToast("글쓰기에 실패했습니다. 권한 설정을 확인해주세요.", true);
        }
    });

    // 3. 삭제 처리 (deleteDoc) - 딜레이 없는 즉각적인 삭제 (낙관적 업데이트)
    confirmDeleteBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        
        const idInput = document.getElementById('delete-post-id');
        const id = idInput.value;
        const targetHash = idInput.dataset.hash;
        const targetRaw = idInput.dataset.raw;
        const inputPassword = deletePasswordInput.value.trim();
        
        if (!id) {
            deleteError.textContent = '게시글 ID가 누락되었습니다. 창을 닫고 다시 시도해주세요.';
            deleteError.style.display = 'block';
            return;
        }

        if (!inputPassword) {
            deleteError.textContent = '비밀번호를 입력해주세요.';
            deleteError.style.display = 'block';
            return;
        }

        const inputHash = await hashPassword(inputPassword);
        
        // 브라우저 캐시에 저장된 비밀번호와 0.001초 만에 로컬 대조
        const isPasswordMatch = (targetHash === inputHash) || (targetRaw === inputPassword) || (targetHash === inputPassword);

        if (isPasswordMatch) {
            // 비밀번호가 맞으면 서버 응답을 기다리지 않고 즉시 모달을 닫아버립니다! (사용자 체감속도 0초)
            closeDeleteModal();
            showToast("게시글이 삭제되었습니다.");
            // 백그라운드에서 파이어베이스에 삭제 요청 전송 (파이어베이스가 알아서 로컬 화면에서도 지워줌)
            db.collection("posts").doc(id).delete().catch(error => {
                console.error("백그라운드 삭제 에러:", error);
                showToast("서버 연결 문제로 삭제가 반영되지 않았을 수 있습니다.", true);
            });
        } else {
            deleteError.textContent = '비밀번호가 일치하지 않습니다.';
            deleteError.style.display = 'block';
            deletePasswordInput.focus();
        }
    });
});
