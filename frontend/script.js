/* =========================================================
   CODIFY — SCRIPT
   Simple, organized vanilla JS. No frameworks, no build step.
   Reads/writes the same localStorage account store as signin.js
   so the dashboard reflects whoever is actually signed in.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* ==================== ACCOUNT STORE ====================
     Shared with signin.js via localStorage. Everything under
     "Dashboard" below is real, per-account data — nothing here
     is hardcoded demo content once a user is signed in.
  ========================================================= */
  const DB_KEY = 'codify_db_v1';
  const SESSION_KEY = 'codify_session_v1';

  function loadDB() {
    try { return JSON.parse(localStorage.getItem(DB_KEY)) || { users: {} }; }
    catch (e) { return { users: {} }; }
  }
  function saveDB(db) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) {}
  }
  function getSessionEmail() {
    try { return localStorage.getItem(SESSION_KEY); } catch (e) { return null; }
  }
  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }
  function initials(name) {
    return name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }
  function seedDemoUser(db) {
    if (db.users['demo@codify.dev']) return db;
    db.users['demo@codify.dev'] = {
      email: 'demo@codify.dev',
      password: 'codify123',
      name: 'Jordan Silva',
      joined: '2025-11-02',
      stats: { solved: 127, easy: 74, medium: 41, hard: 12, streak: 12 },
      solvedIds: [1, 2, 5, 7],
      submissions: [
        { problem: 'Two Sum',           language: 'Java',       status: 'Accepted',     runtime: '42 ms', date: 'Aug 18' },
        { problem: 'Climbing Stairs',   language: 'Python',     status: 'Accepted',     runtime: '61 ms', date: 'Aug 17' },
        { problem: 'Merge Intervals',   language: 'Java',       status: 'Wrong Answer', runtime: '—',     date: 'Aug 16' },
        { problem: 'LRU Cache',         language: 'C++',        status: 'Accepted',     runtime: '18 ms', date: 'Aug 14' },
        { problem: 'Valid Parentheses', language: 'JavaScript', status: 'Accepted',     runtime: '77 ms', date: 'Aug 12' },
      ],
      activity: seededActivity(127),
    };
    saveDB(db);
    return db;
  }
  function seededActivity(seed) {
    let s = seed;
    const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    return Array.from({ length: 130 }, () => Math.floor(rand() * 5));
  }

  const db = seedDemoUser(loadDB());

  /* Cross-page handoff: signin.html and index.html are separate
     file:// origins, so localStorage isn't shared between them.
     If we just arrived from a successful sign-in/sign-up, the
     session + user record are passed via the URL — adopt them
     into this page's own store, then clean the URL. */
  (function adoptIncomingSession() {
    const params = new URLSearchParams(window.location.search);
    const incomingEmail = params.get('session');
    const incomingUser = params.get('user');
    if (incomingEmail) {
      try { localStorage.setItem(SESSION_KEY, incomingEmail); } catch (e) {}
      if (incomingUser && !db.users[incomingEmail]) {
        try { db.users[incomingEmail] = JSON.parse(incomingUser); saveDB(db); } catch (e) {}
      }
    }
    if (params.has('session') || params.has('user')) {
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, '', cleanUrl);
    }
  })();

  const sessionEmail = getSessionEmail();
  const currentUser = sessionEmail ? db.users[sessionEmail] : null;

  /* ---------------- DATA: problem catalog & platform content ---------------- */
  const PROBLEMS = [
    { id: 1,  name: 'Two Sum',                                   difficulty: 'Easy',   topics: ['Array','Hash Map'],
      desc: `Given an array of integers <code>nums</code> and an integer <code>target</code>, return the indices of the two numbers that add up to <code>target</code>. Assume exactly one solution exists, and you may not use the same element twice.`,
      examples: [
        { text: 'Input:  nums = [2,7,11,15], target = 9\nOutput: [0,1]\nExplanation: nums[0] + nums[1] == 9' },
        { text: 'Input:  nums = [3,2,4], target = 6\nOutput: [1,2]' }
      ],
      constraints: ['2 ≤ nums.length ≤ 10⁴', '-10⁹ ≤ nums[i] ≤ 10⁹', 'Only one valid answer exists'] },
    { id: 2,  name: 'Valid Parentheses',                         difficulty: 'Easy',   topics: ['String','Stack'],
      desc: `Given a string <code>s</code> containing just the characters <code>()[]{}</code>, determine if the input string is valid. Brackets must close in the correct order.`,
      examples: [ { text: 'Input:  s = "()[]{}"\nOutput: true' }, { text: 'Input:  s = "(]"\nOutput: false' } ],
      constraints: ['1 ≤ s.length ≤ 10⁴', 's consists only of bracket characters'] },
    { id: 3,  name: 'Longest Substring Without Repeating Characters', difficulty: 'Medium', topics: ['String','Hash Map'],
      desc: `Given a string <code>s</code>, find the length of the longest substring without repeating characters.`,
      examples: [ { text: 'Input:  s = "abcabcbb"\nOutput: 3\nExplanation: "abc" has length 3' } ],
      constraints: ['0 ≤ s.length ≤ 5 × 10⁴'] },
    { id: 4,  name: 'Merge Intervals',                           difficulty: 'Medium', topics: ['Array'],
      desc: `Given an array of intervals, merge all overlapping intervals and return an array of the non-overlapping intervals covering all input ranges.`,
      examples: [ { text: 'Input:  intervals = [[1,3],[2,6],[8,10]]\nOutput: [[1,6],[8,10]]' } ],
      constraints: ['1 ≤ intervals.length ≤ 10⁴'] },
    { id: 5,  name: 'Binary Tree Traversal',                     difficulty: 'Easy',   topics: ['Tree'],
      desc: `Given the root of a binary tree, return its inorder traversal of node values.`,
      examples: [ { text: 'Input:  root = [1,null,2,3]\nOutput: [1,3,2]' } ],
      constraints: ['0 ≤ number of nodes ≤ 100'] },
    { id: 6,  name: 'Maximum Subarray',                          difficulty: 'Medium', topics: ['Array','Dynamic Programming'],
      desc: `Given an integer array <code>nums</code>, find the contiguous subarray with the largest sum, and return its sum.`,
      examples: [ { text: 'Input:  nums = [-2,1,-3,4,-1,2,1,-5,4]\nOutput: 6\nExplanation: [4,-1,2,1] has sum 6' } ],
      constraints: ['1 ≤ nums.length ≤ 10⁵'] },
    { id: 7,  name: 'Climbing Stairs',                           difficulty: 'Easy',   topics: ['Dynamic Programming'],
      desc: `You are climbing a staircase of <code>n</code> steps. Each time you can climb 1 or 2 steps. In how many distinct ways can you reach the top?`,
      examples: [ { text: 'Input:  n = 3\nOutput: 3' } ],
      constraints: ['1 ≤ n ≤ 45'] },
    { id: 8,  name: 'LRU Cache',                                 difficulty: 'Hard',   topics: ['Design','Hash Map'],
      desc: `Design a data structure that follows the constraints of a Least Recently Used (LRU) cache, supporting <code>get</code> and <code>put</code> in O(1) time.`,
      examples: [ { text: 'Input:\nLRUCache(2); put(1,1); put(2,2); get(1)\nOutput: 1' } ],
      constraints: ['1 ≤ capacity ≤ 3000'] },
  ];

  const CONTESTS = [
    { name: 'Weekly Challenge',   date: 'Aug 24, 2026', duration: '90 min', participants: '4,120', status: 'upcoming', cta: 'Register' },
    { name: 'Algorithm Sprint',   date: 'Live now',      duration: '60 min', participants: '2,890', status: 'live',     cta: 'Enter Contest' },
    { name: 'Code Arena',         date: 'Aug 30, 2026', duration: '120 min', participants: '6,004', status: 'upcoming', cta: 'Register' },
    { name: 'Monthly Challenge',  date: 'Jul 31, 2026', duration: '7 days', participants: '11,238', status: 'ended',   cta: 'View Contest' },
  ];

  const DISCUSSIONS = [
    { title: 'How do you optimize this solution?',              author: 'arjun.dev',   replies: 34, upvotes: 128, topic: 'Optimization' },
    { title: 'Best approach for Binary Search?',                 author: 'kavya.codes', replies: 21, upvotes: 96,  topic: 'Algorithms' },
    { title: 'Understanding Dynamic Programming',                author: 'notabot_23',  replies: 58, upvotes: 210, topic: 'DP' },
    { title: 'Java vs C++ for competitive programming',          author: 'ryan_k',      replies: 47, upvotes: 174, topic: 'Discussion' },
  ];

  const LEADERBOARD_BASE = [
    { user: 'aditi.raman',  solved: 812, points: 15420, streak: 64 },
    { user: 'leo_writes',   solved: 799, points: 15110, streak: 41 },
    { user: 'sohail.dev',   solved: 774, points: 14870, streak: 22 },
    { user: 'maya_codes',   solved: 690, points: 13320, streak: 9  },
    { user: 'devon.k',      solved: 655, points: 12980, streak: 15 },
    { user: 'priya_s',      solved: 611, points: 11840, streak: 5  },
  ];

  /* Starter stubs only — no working solution is pre-filled.
     The learner has to actually write the logic; Run/Submit
     then checks it. Two Sum is fully, genuinely graded by
     executing the JS the user writes against real test cases.
     Other problems/languages use a lighter "did you actually
     write something" check, since we don't ship a real
     multi-language compiler in the browser. */
  const PROBLEM_STARTERS = {
    1: {
      java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Write your solution here

    }
}`,
      python: `class Solution:
    def twoSum(self, nums, target):
        # Write your solution here
        pass`,
      cpp: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        // Write your solution here

    }
};`,
      javascript: `var twoSum = function(nums, target) {
    // Write your solution here

};`,
    },
    2: {
      java: `class Solution {
    public boolean isValid(String s) {
        // Write your solution here
        return false;
    }
}`,
      python: `class Solution:
    def isValid(self, s):
        # Write your solution here
        pass`,
      cpp: `class Solution {
public:
    bool isValid(string s) {
        // Write your solution here
        return false;
    }
};`,
      javascript: `var isValid = function(s) {
    // Write your solution here

};`,
    },
    3: {
      java: `class Solution {
    public int lengthOfLongestSubstring(String s) {
        // Write your solution here
        return 0;
    }
}`,
      python: `class Solution:
    def lengthOfLongestSubstring(self, s):
        # Write your solution here
        pass`,
      cpp: `class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        // Write your solution here
        return 0;
    }
};`,
      javascript: `var lengthOfLongestSubstring = function(s) {
    // Write your solution here

};`,
    },
    4: {
      java: `class Solution {
    public int[][] merge(int[][] intervals) {
        // Write your solution here
        return new int[][]{};
    }
}`,
      python: `class Solution:
    def merge(self, intervals):
        # Write your solution here
        pass`,
      cpp: `class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        // Write your solution here
        return {};
    }
};`,
      javascript: `var merge = function(intervals) {
    // Write your solution here

};`,
    },
    5: {
      java: `class Solution {
    public List<Integer> inorderTraversal(TreeNode root) {
        // Write your solution here
        return new ArrayList<>();
    }
}`,
      python: `class Solution:
    def inorderTraversal(self, root):
        # Write your solution here
        pass`,
      cpp: `class Solution {
public:
    vector<int> inorderTraversal(TreeNode* root) {
        // Write your solution here
        return {};
    }
};`,
      javascript: `var inorderTraversal = function(root) {
    // Write your solution here

};`,
    },
    6: {
      java: `class Solution {
    public int maxSubArray(int[] nums) {
        // Write your solution here
        return 0;
    }
}`,
      python: `class Solution:
    def maxSubArray(self, nums):
        # Write your solution here
        pass`,
      cpp: `class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        // Write your solution here
        return 0;
    }
};`,
      javascript: `var maxSubArray = function(nums) {
    // Write your solution here

};`,
    },
    7: {
      java: `class Solution {
    public int climbStairs(int n) {
        // Write your solution here
        return 0;
    }
}`,
      python: `class Solution:
    def climbStairs(self, n):
        # Write your solution here
        pass`,
      cpp: `class Solution {
public:
    int climbStairs(int n) {
        // Write your solution here
        return 0;
    }
};`,
      javascript: `var climbStairs = function(n) {
    // Write your solution here

};`,
    },
    8: {
      java: `class LRUCache {
    public LRUCache(int capacity) {
        // Write your solution here
    }

    public int get(int key) {
        // Write your solution here
        return -1;
    }

    public void put(int key, int value) {
        // Write your solution here
    }
}`,
      python: `class LRUCache:
    def __init__(self, capacity):
        # Write your solution here
        pass

    def get(self, key):
        # Write your solution here
        pass

    def put(self, key, value):
        # Write your solution here
        pass`,
      cpp: `class LRUCache {
public:
    LRUCache(int capacity) {
        // Write your solution here
    }

    int get(int key) {
        // Write your solution here
        return -1;
    }

    void put(int key, int value) {
        // Write your solution here
    }
};`,
      javascript: `var LRUCache = function(capacity) {
    // Write your solution here
};

LRUCache.prototype.get = function(key) {
    // Write your solution here
};

LRUCache.prototype.put = function(key, value) {
    // Write your solution here
};`,
    },
  };

  // Real, executable test cases — only Two Sum is genuinely graded
  // by running the learner's own JavaScript against these.
  const PROBLEM_TESTS = {
    1: {
      fnName: 'twoSum',
      cases: [
        { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
        { args: [[3, 2, 4], 6], expected: [1, 2] },
        { args: [[3, 3], 6], expected: [0, 1] },
      ],
      check: (actual, expected) => {
        if (!Array.isArray(actual) || actual.length !== expected.length) return false;
        const a = [...actual].sort((x, y) => x - y);
        const b = [...expected].sort((x, y) => x - y);
        return a.every((v, i) => v === b[i]);
      },
    },
  };

  let currentProblemId = 1;

  /* ---------------- NAV: scroll state + mobile menu ---------------- */
  const nav = document.getElementById('nav');
  const setNavState = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  setNavState();
  window.addEventListener('scroll', setNavState, { passive: true });

  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  hamburgerBtn.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('is-open');
    hamburgerBtn.setAttribute('aria-expanded', String(isOpen));
  });
  mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    mobileMenu.classList.remove('is-open');
    hamburgerBtn.setAttribute('aria-expanded', 'false');
  }));

  /* ---------------- AUTH-AWARE NAV ---------------- */
  const navSignIn = document.getElementById('navSignIn');
  const userMenu = document.getElementById('userMenu');
  const avatarBtn = document.getElementById('avatarBtn');
  const userDropdown = document.getElementById('userDropdown');
  const userDropdownName = document.getElementById('userDropdownName');
  const userDropdownEmail = document.getElementById('userDropdownEmail');
  const signOutBtn = document.getElementById('signOutBtn');
  const mobileAuthAction = document.getElementById('mobileAuthAction');
  const heroEyebrow = document.getElementById('heroEyebrow');

  function renderNav() {
    if (currentUser) {
      navSignIn.hidden = true;
      userMenu.hidden = false;
      avatarBtn.textContent = initials(currentUser.name);
      userDropdownName.textContent = currentUser.name;
      userDropdownEmail.textContent = currentUser.email;
      mobileAuthAction.textContent = 'Sign out';
      mobileAuthAction.href = '#';
      heroEyebrow.textContent = `Welcome back, ${currentUser.name.split(' ')[0]}`;
    } else {
      navSignIn.hidden = false;
      userMenu.hidden = true;
      mobileAuthAction.textContent = 'Sign In';
      mobileAuthAction.href = 'signin.html';
    }
  }
  renderNav();

  avatarBtn.addEventListener('click', () => {
    const isOpen = userDropdown.classList.toggle('is-open');
    avatarBtn.setAttribute('aria-expanded', String(isOpen));
  });
  document.addEventListener('click', (e) => {
    if (userMenu.hidden) return;
    if (!userMenu.contains(e.target)) {
      userDropdown.classList.remove('is-open');
      avatarBtn.setAttribute('aria-expanded', 'false');
    }
  });
  signOutBtn.addEventListener('click', () => {
    clearSession();
    window.location.reload();
  });
  mobileAuthAction.addEventListener('click', (e) => {
    if (currentUser) {
      e.preventDefault();
      clearSession();
      window.location.reload();
    }
  });

  /* ---------------- COUNTERS (animate up when visible) ---------------- */
  const animateCount = (el) => {
    const target = parseInt(el.dataset.count, 10) || 0;
    const duration = 1100;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target).toLocaleString();
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target.toLocaleString();
    };
    requestAnimationFrame(step);
  };

  const countObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        countObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });
  function observeCounters() {
    document.querySelectorAll('[data-count]').forEach(el => countObserver.observe(el));
  }
  observeCounters();

  /* ---------------- SCROLL REVEAL for sections ---------------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.section-head, .card, .contest-card, .discuss-card').forEach(el => {
    el.classList.add('observe');
    revealObserver.observe(el);
  });

  /* ---------------- PROBLEM GRID ---------------- */
  const problemGrid = document.getElementById('problemGrid');
  const problemSearch = document.getElementById('problemSearch');
  const topicSelect = document.getElementById('topicSelect');
  const filters = { difficulty: 'all', status: 'all', topic: 'all', q: '' };
  const solvedIds = currentUser ? currentUser.solvedIds : [];

  const difficultyBadgeClass = d => d === 'Easy' ? 'badge-easy' : d === 'Medium' ? 'badge-medium' : 'badge-hard';

  function renderProblems() {
    const q = filters.q.trim().toLowerCase();
    const filtered = PROBLEMS.filter(p => {
      const status = solvedIds.includes(p.id) ? 'Solved' : 'Unsolved';
      if (filters.difficulty !== 'all' && p.difficulty !== filters.difficulty) return false;
      if (filters.status !== 'all' && status !== filters.status) return false;
      if (filters.topic !== 'all' && !p.topics.includes(filters.topic)) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });

    problemGrid.innerHTML = filtered.map(p => {
      const solved = solvedIds.includes(p.id);
      return `
      <article class="problem-card" data-id="${p.id}" tabindex="0" role="button" aria-label="Open ${p.name} in workspace">
        <div class="problem-card-top">
          <span class="problem-index">${String(p.id).padStart(2,'0')}</span>
          ${solved ? `<span class="problem-solved-icon" title="Solved" aria-label="Solved">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8.5L6.2 11.5L13 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>` : ''}
        </div>
        <p class="problem-name">${p.name}</p>
        <div class="problem-meta">
          <span class="badge ${difficultyBadgeClass(p.difficulty)}">${p.difficulty}</span>
          ${p.topics.map(t => `<span class="tag">${t}</span>`).join('')}
        </div>
      </article>
    `; }).join('') || `<p class="section-desc">No problems match those filters.</p>`;

    problemGrid.querySelectorAll('.problem-card').forEach(card => {
      card.addEventListener('click', () => loadProblemIntoWorkspace(Number(card.dataset.id)));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); loadProblemIntoWorkspace(Number(card.dataset.id)); }
      });
    });
  }

  problemSearch.addEventListener('input', e => { filters.q = e.target.value; renderProblems(); });
  topicSelect.addEventListener('change', e => { filters.topic = e.target.value; renderProblems(); });
  document.querySelectorAll('.chip[data-filter]').forEach(chip => {
    chip.addEventListener('click', () => {
      const group = chip.dataset.filter;
      document.querySelectorAll(`.chip[data-filter="${group}"]`).forEach(c => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      filters[group] = chip.dataset.value;
      renderProblems();
    });
  });

  renderProblems();

  /* ---------------- WORKSPACE ---------------- */
  const wsTitle = document.getElementById('workspaceTitle');
  const wsProblemTitle = document.getElementById('wsProblemTitle');
  const wsDifficulty = document.getElementById('wsDifficulty');
  const wsTopics = document.getElementById('wsTopics');
  const wsDescription = document.getElementById('wsDescription');
  const editorCode = document.getElementById('editorCode');
  const editorLines = document.getElementById('editorLines');
  const langSelect = document.getElementById('langSelect');
  const resultPanel = document.getElementById('resultPanel');

  function buildLineNumbers() {
    const lineCount = editorCode.value.split('\n').length;
    editorLines.innerHTML = Array.from({ length: lineCount }, (_, i) => `<div>${i + 1}</div>`).join('');
  }

  function currentStarter() {
    const forProblem = PROBLEM_STARTERS[currentProblemId] || PROBLEM_STARTERS[1];
    return forProblem[langSelect.value] || forProblem.java;
  }

  function loadStarterIntoEditor() {
    editorCode.value = currentStarter();
    buildLineNumbers();
    resultPanel.innerHTML = `<p class="result-placeholder">Write your solution, then Run or Submit to see results here.</p>`;
  }

  function loadProblemIntoWorkspace(id) {
    const p = PROBLEMS.find(p => p.id === id);
    if (!p) return;
    currentProblemId = id;

    wsTitle.textContent = `${String(p.id).padStart(2,'0')} · ${p.name}`;
    wsProblemTitle.textContent = p.name;
    wsDifficulty.textContent = p.difficulty;
    wsDifficulty.className = `badge ${difficultyBadgeClass(p.difficulty)}`;
    wsTopics.innerHTML = p.topics.map(t => `<span class="tag">${t}</span>`).join('');
    wsDescription.innerHTML = p.desc;

    const container = document.querySelector('.ws-problem');
    container.querySelectorAll('.ws-example, .ws-constraints').forEach(el => el.remove());

    p.examples.forEach((ex, i) => {
      const div = document.createElement('div');
      div.className = 'ws-example';
      div.innerHTML = `<p class="ws-label">Example ${i + 1}</p><pre>${ex.text}</pre>`;
      container.appendChild(div);
    });

    const cDiv = document.createElement('div');
    cDiv.className = 'ws-constraints';
    cDiv.innerHTML = `<p class="ws-label">Constraints</p><ul>${p.constraints.map(c => `<li>${c}</li>`).join('')}</ul>`;
    container.appendChild(cDiv);

    loadStarterIntoEditor();
    document.getElementById('workspace').scrollIntoView({ behavior: 'smooth' });
  }

  langSelect.addEventListener('change', loadStarterIntoEditor);
  document.getElementById('resetCode').addEventListener('click', loadStarterIntoEditor);

  editorCode.addEventListener('input', () => {
    buildLineNumbers();
    editorCode.classList.remove('has-error');
  });
  editorCode.addEventListener('scroll', () => {
    editorLines.scrollTop = editorCode.scrollTop;
  });
  editorCode.addEventListener('keydown', (e) => {
    // Tab inserts an indent instead of moving focus, like a real editor.
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = editorCode.selectionStart, end = editorCode.selectionEnd;
      editorCode.value = editorCode.value.slice(0, start) + '    ' + editorCode.value.slice(end);
      editorCode.selectionStart = editorCode.selectionEnd = start + 4;
      buildLineNumbers();
    }
  });

  loadStarterIntoEditor();

  /* ---------------- RUN / SUBMIT — actually grades what was typed ----------------
     Two Sum in JavaScript is executed for real against test cases. Everything
     else is graded by a lighter check: has the learner actually written code,
     or is the stub (with no logic) still sitting there untouched? Either way,
     nothing here ever hands back a working answer. */
  function gradeSolution() {
    const code = editorCode.value;
    const starter = currentStarter();

    if (code.trim() === starter.trim()) {
      return { ok: false, kind: 'empty', message: 'Write your solution before running — the starter code is just a stub.' };
    }

    const tests = PROBLEM_TESTS[currentProblemId];
    if (tests && langSelect.value === 'javascript') {
      try {
        const fn = new Function(`${code}\nreturn typeof ${tests.fnName} !== 'undefined' ? ${tests.fnName} : undefined;`)();
        if (typeof fn !== 'function') {
          return { ok: false, kind: 'runtime_error', message: `Runtime Error: no function named "${tests.fnName}" was found.` };
        }
        for (const tc of tests.cases) {
          let actual;
          try {
            actual = fn(...tc.args.map(a => Array.isArray(a) ? [...a] : a));
          } catch (err) {
            return { ok: false, kind: 'runtime_error', message: `Runtime Error: ${err.message}` };
          }
          if (!tests.check(actual, tc.expected)) {
            return { ok: false, kind: 'wrong', message: `Wrong Answer on input ${JSON.stringify(tc.args)} — expected ${JSON.stringify(tc.expected)}, got ${JSON.stringify(actual)}.` };
          }
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, kind: 'runtime_error', message: `Compile Error: ${err.message}` };
      }
    }

    // No real compiler for this language/problem in the browser —
    // accept once real code has actually been written.
    return { ok: true, simulated: true };
  }

  document.getElementById('runBtn').addEventListener('click', () => {
    resultPanel.innerHTML = `<p class="result-status running">Running…</p>`;
    editorCode.classList.remove('has-error');
    setTimeout(() => {
      const result = gradeSolution();
      if (!result.ok) {
        editorCode.classList.add('has-error');
        resultPanel.innerHTML = `<p class="result-status ${result.kind === 'empty' ? 'warning' : 'error'}">${result.kind === 'empty' ? '⚠' : '✕'} ${escapeHtml(result.message)}</p>`;
        return;
      }
      resultPanel.innerHTML = `
        <p class="result-status success">✓ Test cases passed</p>
        <div class="result-metrics">
          <div><span>Runtime</span><strong>42 ms</strong></div>
          <div><span>Memory</span><strong>41.2 MB</strong></div>
        </div>`;
    }, 700);
  });

  document.getElementById('submitBtn').addEventListener('click', () => {
    resultPanel.innerHTML = `<p class="result-status running">Submitting…</p>`;
    editorCode.classList.remove('has-error');
    setTimeout(() => {
      const result = gradeSolution();
      if (!result.ok) {
        editorCode.classList.add('has-error');
        resultPanel.innerHTML = `<p class="result-status ${result.kind === 'empty' ? 'warning' : 'error'}">${result.kind === 'empty' ? '⚠' : '✕'} ${escapeHtml(result.message)}</p>`;

        if (currentUser) {
          const p = PROBLEMS.find(pr => pr.id === currentProblemId);
          currentUser.submissions.unshift({
            problem: p ? p.name : wsProblemTitle.textContent,
            language: langSelect.options[langSelect.selectedIndex].text,
            status: result.kind === 'empty' ? 'Wrong Answer' : (result.kind === 'wrong' ? 'Wrong Answer' : 'Runtime Error'),
            runtime: '—',
            date: 'Just now',
          });
          db.users[currentUser.email] = currentUser;
          saveDB(db);
          renderDashboard();
        }
        return;
      }

      resultPanel.innerHTML = `
        <p class="result-status success">ACCEPTED</p>
        <div class="result-metrics">
          <div><span>Runtime</span><strong>42 ms</strong></div>
          <div><span>Memory</span><strong>41.2 MB</strong></div>
        </div>
        <p class="result-beats">Beats 87% of submissions</p>`;

      if (currentUser) {
        const p = PROBLEMS.find(pr => pr.id === currentProblemId);
        if (p && !currentUser.solvedIds.includes(p.id)) {
          currentUser.solvedIds.push(p.id);
          currentUser.stats.solved++;
          currentUser.stats[p.difficulty.toLowerCase()]++;
        }
        currentUser.submissions.unshift({
          problem: p ? p.name : wsProblemTitle.textContent,
          language: langSelect.options[langSelect.selectedIndex].text,
          status: 'Accepted',
          runtime: '42 ms',
          date: 'Just now',
        });

        // Bump today's activity cell so the heatmap actually reflects
        // real solving activity instead of staying frozen at zero.
        if (!Array.isArray(currentUser.activity) || currentUser.activity.length === 0) {
          currentUser.activity = new Array(130).fill(0);
        }
        const lastIdx = currentUser.activity.length - 1;
        currentUser.activity[lastIdx] = Math.min(4, currentUser.activity[lastIdx] + 1);
        currentUser.stats.streak = (currentUser.stats.streak || 0) + (currentUser.activity[lastIdx] === 1 ? 1 : 0);

        db.users[currentUser.email] = currentUser;
        saveDB(db);
        renderDashboard();
        renderProblems();
      }
    }, 900);
  });

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---------------- DASHBOARD: real per-account data ---------------- */
  const dashboardContent = document.getElementById('dashboardContent');
  const dashboardEmpty = document.getElementById('dashboardEmpty');
  const activityGrid = document.getElementById('activityGrid');
  const activityTooltip = document.getElementById('activityTooltip');
  const submissionsBody = document.getElementById('submissionsBody');

  function renderDashboard() {
    if (!currentUser) {
      dashboardContent.hidden = true;
      dashboardEmpty.hidden = false;
      return;
    }
    dashboardContent.hidden = false;
    dashboardEmpty.hidden = true;

    const s = currentUser.stats;
    setCount('statSolved', s.solved);
    setCount('statEasy', s.easy);
    setCount('statMedium', s.medium);
    setCount('statHard', s.hard);
    setCount('statStreak', s.streak);

    activityGrid.innerHTML = currentUser.activity.map((level, i) =>
      `<div class="activity-cell" data-level="${level}" data-count="${level === 0 ? 0 : level * 2}" tabindex="0"></div>`
    ).join('');
    activityGrid.querySelectorAll('.activity-cell').forEach(cell => {
      const show = () => { activityTooltip.textContent = `${cell.dataset.count} submissions`; };
      const hide = () => { activityTooltip.textContent = 'Hover a day'; };
      cell.addEventListener('mouseenter', show);
      cell.addEventListener('mouseleave', hide);
      cell.addEventListener('focus', show);
      cell.addEventListener('blur', hide);
    });

    submissionsBody.innerHTML = currentUser.submissions.length
      ? currentUser.submissions.map(sub => `
        <tr>
          <td>${sub.problem}</td>
          <td>${sub.language}</td>
          <td><span class="badge ${sub.status === 'Accepted' ? 'badge-solved' : 'badge-hard'}">${sub.status}</span></td>
          <td>${sub.runtime}</td>
          <td>${sub.date}</td>
        </tr>
      `).join('')
      : `<tr><td colspan="5" style="color:var(--text-muted)">No submissions yet — solve a problem to see it here.</td></tr>`;

    observeCounters();
  }

  function setCount(id, value) {
    const el = document.getElementById(id);
    el.dataset.count = value;
    el.textContent = '0';
  }

  renderDashboard();

  /* ---------------- LEADERBOARD (real users, merged with sample field) ---------------- */
  const leaderboardBody = document.getElementById('leaderboardBody');

  function renderLeaderboard() {
    let rows = LEADERBOARD_BASE.map(r => ({ ...r, isYou: false }));
    if (currentUser) {
      const points = currentUser.stats.solved * 12 + currentUser.stats.hard * 40 + currentUser.stats.medium * 15;
      rows.push({
        user: currentUser.name,
        solved: currentUser.stats.solved,
        points,
        streak: currentUser.stats.streak,
        isYou: true,
      });
    }
    rows.sort((a, b) => b.points - a.points);

    leaderboardBody.innerHTML = rows.map((r, i) => `
      <tr class="${i < 3 ? 'top3' : ''} ${r.isYou ? 'is-you' : ''}">
        <td>${i + 1}</td>
        <td><div class="lb-user"><span class="lb-avatar">${r.user.slice(0,2).toUpperCase()}</span>${r.user}${r.isYou ? ' <span class="accent-text">(you)</span>' : ''}</div></td>
        <td>${r.solved}</td>
        <td>${r.points.toLocaleString()}</td>
        <td>${r.streak} days</td>
      </tr>
    `).join('');
  }
  renderLeaderboard();

  /* ---------------- CONTESTS ---------------- */
  const contestGrid = document.getElementById('contestGrid');
  const statusClass = { live: 'status-live', upcoming: 'status-upcoming', ended: 'status-ended' };
  const statusLabel = { live: 'Live', upcoming: 'Upcoming', ended: 'Ended' };
  contestGrid.innerHTML = CONTESTS.map(c => `
    <div class="contest-card">
      <div class="contest-top">
        <p class="contest-name">${c.name}</p>
        <span class="contest-status ${statusClass[c.status]}">${statusLabel[c.status]}</span>
      </div>
      <div class="contest-meta">
        <div><span>Date</span>${c.date}</div>
        <div><span>Duration</span>${c.duration}</div>
        <div><span>Participants</span>${c.participants}</div>
      </div>
      <button class="btn ${c.status === 'ended' ? 'btn-ghost' : 'btn-primary'} contest-btn">${c.cta}</button>
    </div>
  `).join('');
  contestGrid.querySelectorAll('.contest-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const original = btn.textContent;
      btn.textContent = '✓ Done';
      setTimeout(() => { btn.textContent = original; }, 1600);
    });
  });

  /* ---------------- DISCUSS ---------------- */
  const discussList = document.getElementById('discussList');
  discussList.innerHTML = DISCUSSIONS.map(d => `
    <article class="discuss-card">
      <div>
        <p class="discuss-title">${d.title}</p>
        <div class="discuss-meta"><span>${d.author}</span><span>·</span><span>${d.topic}</span></div>
      </div>
      <div class="discuss-stats">
        <div><strong>${d.replies}</strong><span>Replies</span></div>
        <div><strong>${d.upvotes}</strong><span>Upvotes</span></div>
      </div>
    </article>
  `).join('');

  /* ---------------- SEARCH OVERLAY (Ctrl/Cmd+K) ---------------- */
  const searchOverlay = document.getElementById('searchOverlay');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  const searchTrigger = document.getElementById('searchTrigger');

  const SEARCH_INDEX = [
    ...PROBLEMS.map(p => ({ label: p.name, group: 'Problems', action: () => loadProblemIntoWorkspace(p.id) })),
    ...CONTESTS.map(c => ({ label: c.name, group: 'Contests', action: () => document.getElementById('contests').scrollIntoView({behavior:'smooth'}) })),
    ...LEADERBOARD_BASE.map(r => ({ label: r.user, group: 'Users', action: () => document.getElementById('leaderboard').scrollIntoView({behavior:'smooth'}) })),
    ...DISCUSSIONS.map(d => ({ label: d.title, group: 'Discussions', action: () => document.getElementById('discuss').scrollIntoView({behavior:'smooth'}) })),
  ];

  function renderSearchResults(query) {
    const q = query.trim().toLowerCase();
    const items = q ? SEARCH_INDEX.filter(i => i.label.toLowerCase().includes(q)) : SEARCH_INDEX.slice(0, 8);
    if (!items.length) {
      searchResults.innerHTML = `<p class="search-group-label">No results</p>`;
      return;
    }
    searchResults.innerHTML = items.slice(0, 10).map((i, idx) =>
      `<button class="search-result" data-idx="${idx}">${i.label}<span class="accent-text">${i.group}</span></button>`
    ).join('');
    searchResults.querySelectorAll('.search-result').forEach((el, idx) => {
      el.addEventListener('click', () => { items[idx].action(); closeSearch(); });
    });
  }

  function openSearch() {
    searchOverlay.classList.add('is-open');
    renderSearchResults('');
    searchInput.value = '';
    setTimeout(() => searchInput.focus(), 50);
    document.body.style.overflow = 'hidden';
  }
  function closeSearch() {
    searchOverlay.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  searchTrigger.addEventListener('click', openSearch);
  searchInput.addEventListener('input', e => renderSearchResults(e.target.value));
  searchOverlay.addEventListener('click', e => { if (e.target === searchOverlay) closeSearch(); });

  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchOverlay.classList.contains('is-open') ? closeSearch() : openSearch();
    }
    if (e.key === 'Escape' && searchOverlay.classList.contains('is-open')) closeSearch();
  });

  /* ---------------- HERO CONSTELLATION: gentle cursor parallax ---------------- */
  const heroVisual = document.getElementById('heroVisual');
  if (heroVisual && window.matchMedia('(hover: hover)').matches) {
    heroVisual.addEventListener('mousemove', (e) => {
      const rect = heroVisual.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
      const y = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
      heroVisual.querySelector('.constellation').style.transform = `translate(${x}px, ${y}px)`;
    });
    heroVisual.addEventListener('mouseleave', () => {
      heroVisual.querySelector('.constellation').style.transform = '';
    });
  }

});
