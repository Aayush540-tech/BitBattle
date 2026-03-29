const fs = require('fs');
const path = require('path');

class ProblemService {
    constructor() {
        this.problems = {
            easy: [],
            medium: [],
            hard: []
        };
        this.cachePath = path.join(__dirname, 'problems.json');
        this.loadStaticCache();
    }

    loadStaticCache() {
        try {
            if (fs.existsSync(this.cachePath)) {
                const data = JSON.parse(fs.readFileSync(this.cachePath, 'utf8'));
                this.problems.easy = data.easy || [];
                this.problems.medium = data.medium || [];
                this.problems.hard = data.hard || [];
                console.log(`Loaded ${this.totalCount()} problems from static cache.`);
            }
        } catch (err) {
            console.error("Error loading static cache:", err);
        }
    }

    totalCount() {
        return this.problems.easy.length + this.problems.medium.length + this.problems.hard.length;
    }

    async refreshDynamicProblems() {
        console.log("Refreshing dynamic problems from APIs...");
        await Promise.allSettled([
            this.fetchCodeforces(),
            this.fetchAtCoder()
        ]);
        console.log(`Dynamic refresh complete. Total problems: ${this.totalCount()}`);

        // Schedule next update in 24 hours
        if (!this.updateInterval) {
            this.updateInterval = setInterval(() => {
                this.refreshDynamicProblems();
            }, 24 * 60 * 60 * 1000);
            console.log("Background problem updates scheduled for every 24 hours.");
        }
    }

    async fetchCodeforces() {
        try {
            const resp = await fetch('https://codeforces.com/api/problemset.problems');
            const data = await resp.json();
            if (data.status === 'OK') {
                const cfProblems = data.result.problems;
                cfProblems.forEach(p => {
                    const rating = p.rating;
                    if (!rating) return;

                    let difficulty = null;
                    if (rating >= 1000 && rating <= 1200) difficulty = 'easy';
                    else if (rating >= 1300 && rating <= 1500) difficulty = 'medium';
                    else if (rating > 1500 && rating <= 1700) difficulty = 'hard';

                    if (difficulty) {
                        this.problems[difficulty].push({
                            title: `${p.index}. ${p.name}`,
                            platform: 'Codeforces',
                            url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`,
                            id: `cf-${p.contestId}-${p.index}`,
                            timeLimit: difficulty === 'easy' ? 15 : (difficulty === 'medium' ? 30 : 45)
                        });
                    }
                });
                console.log(`Integrated ${cfProblems.length} problems from Codeforces.`);
            }
        } catch (err) {
            console.error("Failed to fetch Codeforces problems:", err.message);
        }
    }

    async fetchAtCoder() {
        try {
            // Using the Kenkoooo merged problems list which is common for such integrations
            const resp = await fetch('https://kenkoooo.com/atcoder/resources/merged-problems.json');
            const data = await resp.json();

            data.forEach(p => {
                // Simple heuristic for AtCoder difficulty based on point values
                // Note: Actual difficulty varies, but A/B are usually easy, C/D medium, E/F hard
                let difficulty = 'easy';
                if (p.id.includes('_c') || p.id.includes('_d')) difficulty = 'medium';
                if (p.id.includes('_e') || p.id.includes('_f')) difficulty = 'hard';

                this.problems[difficulty].push({
                    title: p.title || p.id,
                    platform: 'AtCoder',
                    url: `https://atcoder.jp/contests/${p.contest_id}/tasks/${p.id}`,
                    id: `ac-${p.id}`,
                    timeLimit: difficulty === 'easy' ? 15 : (difficulty === 'medium' ? 30 : 45)
                });
            });
            console.log(`Integrated ${data.length} problems from AtCoder.`);
        } catch (err) {
            console.error("Failed to fetch AtCoder problems:", err.message);
        }
    }

    getRandomProblem(difficulty) {
        const list = this.problems[difficulty];
        if (!list || list.length === 0) return null;
        return list[Math.floor(Math.random() * list.length)];
    }
}

module.exports = new ProblemService();
