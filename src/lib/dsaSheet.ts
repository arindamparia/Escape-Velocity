// Curated Striver A2Z Medium/Hard Core curriculum mapped to the 13-week spiral plan.
// Designed to break the "restart at Arrays" loop: Easy boilerplate is skipped by default,
// Week 1 calibrates across 5 distinct patterns, and every advanced approach lands by Week 9.
import { leetcodeUrl } from '../../shared/constants'

export type DsaPatternId =
  | 'arrays-prefix'
  | 'sliding-window'
  | 'binary-search'
  | 'intervals-greedy'
  | 'heaps-streams'
  | 'monotonic-stack'
  | 'linked-list'
  | 'trees-bst'
  | 'graphs-traversal'
  | 'graphs-advanced'
  | 'dp-foundations'
  | 'dp-advanced'
  | 'backtracking-bits'
  | 'tries-strings'

export interface DsaPattern {
  id: DsaPatternId
  name: string
  shortName: string
  weeks: number[]
  summary: string
}

export type DsaSource = 'both' | 'neetcode' | 'striver'

export interface DsaProblem {
  id: string
  lcNumber: number
  slug: string
  title: string
  difficulty: 'medium' | 'hard'
  pattern: DsaPatternId
  tier: 'core' | 'extra'
  week: number
  /** 0 = Mon slot ... 4 = Fri slot inside the plan week */
  daySlot?: 0 | 1 | 2 | 3 | 4
  boss?: boolean
  approachHint: string
  company?: string
  /** Whether problem appears in NeetCode 150, Striver A2Z, or both (must-do intersection). */
  source: DsaSource
  /** Calibrated target time-box in minutes (25 medium, 30 design medium, 40 hard/boss). */
  targetMin: number
  /** Concise target time/space complexity revealed in Hint Step 3. */
  complexity: string
  /** True for non-foundational patterns; Slot 3 never regresses to foundational while advanced remain. */
  isAdvanced: boolean
}

/** Foundational patterns that Slot 3 must never regress to while advanced patterns remain unsolved. */
export const FOUNDATIONAL_PATTERNS = new Set<DsaPatternId>(['arrays-prefix', 'sliding-window', 'linked-list'])

/** Canonical NeetCode 150 Medium/Hard set numbers (used to compute the NeetCode ∩ Striver must-do badge). */
const NEETCODE_150 = new Set<number>([
  2, 3, 4, 5, 7, 10, 11, 15, 17, 19, 22, 23, 25, 33, 36, 39, 40, 42, 43, 45, 46, 48, 49, 50, 51, 53, 54, 55, 56, 57,
  62, 72, 73, 74, 76, 78, 79, 84, 90, 91, 97, 98, 102, 105, 115, 124, 127, 128, 130, 131, 133, 134, 138, 139, 143,
  146, 150, 152, 153, 155, 167, 198, 199, 200, 207, 208, 210, 211, 212, 213, 215, 230, 235, 236, 238, 239, 253, 261,
  269, 271, 287, 295, 297, 300, 309, 312, 322, 323, 329, 332, 347, 355, 371, 416, 417, 424, 435, 494, 518, 567, 621,
  647, 678, 684, 695, 703, 739, 743, 763, 778, 787, 846, 853, 875, 973, 981, 994, 1143, 1448, 1584, 1851,
])

/** Default time/space complexity hint per pattern family (revealed only on Hint 3/3). */
const DEFAULT_COMPLEXITY: Record<DsaPatternId, string> = {
  'arrays-prefix': 'O(n) time · O(n) space',
  'sliding-window': 'O(n) time · O(min(n, Σ)) space',
  'binary-search': 'O(n log R) or O(log n) time · O(1) space',
  'intervals-greedy': 'O(n log n) time · O(n) space',
  'heaps-streams': 'O(n log k) time · O(k) space',
  'monotonic-stack': 'O(n) amortized time · O(n) space',
  'linked-list': 'O(n) time · O(1) extra space',
  'trees-bst': 'O(n) time · O(h) recursion/queue space',
  'graphs-traversal': 'O(V + E) or O(E log V) time · O(V + E) space',
  'graphs-advanced': 'O(E α(V)) or O(E log V) time · O(V + E) space',
  'dp-foundations': 'O(n · W) time · O(W) rolling space',
  'dp-advanced': 'O(n²) or O(n log n) time · O(n) or O(n²) space',
  'backtracking-bits': 'Exponential pruned DFS · O(depth) stack space',
  'tries-strings': 'O(L) or O(n + m) time · O(total chars) space',
}

const DESIGN_MEDIUM_NUMS = new Set<number>([146, 155, 173, 208, 211, 355, 981])
const NEETCODE_ONLY_EXTRA = new Set<number>([
  10, 11, 36, 43, 46, 49, 55, 91, 97, 133, 134, 143, 150, 167, 207, 211, 212, 235, 238, 261, 271, 287,
  323, 329, 332, 371, 417, 567, 647, 684, 695, 703, 739, 763, 853, 973, 981, 1448, 1851,
])

export const DSA_PATTERNS: DsaPattern[] = [
  { id: 'arrays-prefix', name: 'Arrays, Prefix & Hashing', shortName: 'Arrays / Prefix', weeks: [1, 2], summary: 'Subarray prefix maps, XOR, matrix transforms, Dutch flag, and merge-sort counting.' },
  { id: 'sliding-window', name: 'Sliding Window & Two Pointers', shortName: 'Sliding Window', weeks: [1, 2, 11], summary: 'Shrinkable windows, frequency maps, and exact-K via atMost(K) − atMost(K−1).' },
  { id: 'binary-search', name: 'Binary Search & On Answers', shortName: 'BS on Answer', weeks: [1, 3, 12], summary: 'Rotated arrays, monotonic feasibility predicates, and partition minimization.' },
  { id: 'intervals-greedy', name: 'Intervals & Greedy', shortName: 'Intervals / Greedy', weeks: [3, 10], summary: 'Sort by start/end, sweep-line overlaps, jump horizons, and two-pass greedy.' },
  { id: 'heaps-streams', name: 'Heaps & Running Streams', shortName: 'Heaps / Streams', weeks: [3, 10], summary: 'Top-K, K-way merge, cooldown schedulers, and dual-heap medians.' },
  { id: 'monotonic-stack', name: 'Monotonic Stack, Deque & Design', shortName: 'Mono Stack / LRU', weeks: [6, 7], summary: 'Nearest smaller/greater bounds, sliding window deque, histograms, LRU/LFU.' },
  { id: 'linked-list', name: 'Linked List Hard', shortName: 'Linked List', weeks: [8, 12], summary: 'Random-pointer cloning, merge-sort on lists, and k-group reversal.' },
  { id: 'trees-bst', name: 'Trees & BSTs', shortName: 'Trees / BST', weeks: [1, 6, 11], summary: 'Post-order returns, parent-map BFS, construction, serialization, and BST invariants.' },
  { id: 'graphs-traversal', name: 'Graphs I: BFS, Topo & Dijkstra', shortName: 'Graphs I', weeks: [1, 4], summary: 'Multi-source BFS, bipartiteness, Kahn topo sort, and shortest paths.' },
  { id: 'graphs-advanced', name: 'Graphs II: DSU, MST & Bridges', shortName: 'Graphs II (DSU)', weeks: [7, 11], summary: 'Union-find merging, grid components, Kruskal MST, and Tarjan bridges.' },
  { id: 'dp-foundations', name: 'DP I: 1D, Grids & Knapsack', shortName: 'DP I (Knapsack)', weeks: [5], summary: 'State transitions, grid rolling arrays, subset sum, and unbounded knapsack.' },
  { id: 'dp-advanced', name: 'DP II: LIS, Strings, Stocks & MCM', shortName: 'DP II (MCM/LIS)', weeks: [8, 9], summary: 'Patience sorting, 2D string DP, state-machine stocks, and interval partitioning.' },
  { id: 'backtracking-bits', name: 'Backtracking & Bit Manipulation', shortName: 'Backtrack / Bits', weeks: [9, 10, 11], summary: 'Pruned search, constraint boards, XOR partitioning, and binary exponentiation.' },
  { id: 'tries-strings', name: 'Tries & Advanced Strings (KMP)', shortName: 'Tries / KMP', weeks: [9, 12], summary: 'Prefix trees, bitwise XOR tries, LPS/KMP matching, and palindrome prefixes.' },
]

export const DSA_PATTERN_BY_ID = new Map(DSA_PATTERNS.map((p) => [p.id, p]))

/** Priority order when suggesting coldest patterns (advanced patterns first, never restarting Arrays). */
export const PATTERN_PRIORITY: DsaPatternId[] = [
  'dp-foundations', 'dp-advanced', 'graphs-traversal', 'graphs-advanced',
  'binary-search', 'monotonic-stack', 'tries-strings', 'trees-bst',
  'heaps-streams', 'sliding-window', 'intervals-greedy', 'backtracking-bits',
  'linked-list', 'arrays-prefix',
]

// Helper to keep declarations compact and typo-free.
type Seed = [number, string, string, 'medium' | 'hard', DsaPatternId, 'core' | 'extra', number, (0 | 1 | 2 | 3 | 4 | 'boss')?, string?, string?]

const SEEDS: Seed[] = [
  // ---- WEEK 1: 5-Pattern Calibration Mix (breaks the Arrays curse on Day 1)
  [560, 'subarray-sum-equals-k', 'Subarray Sum Equals K', 'medium', 'arrays-prefix', 'core', 1, 0, 'Count prior prefix sums equal to (sum − k) in a hash map.'],
  [3, 'longest-substring-without-repeating-characters', 'Longest Substring Without Repeating Characters', 'medium', 'sliding-window', 'core', 1, 1, 'Maintain last-seen index map and jump left pointer past duplicates.'],
  [875, 'koko-eating-bananas', 'Koko Eating Bananas', 'medium', 'binary-search', 'core', 1, 2, 'Binary search the smallest eating speed where total ceil(pile/speed) ≤ h.'],
  [543, 'diameter-of-binary-tree', 'Diameter of Binary Tree', 'medium', 'trees-bst', 'core', 1, 3, 'Return height from DFS while updating global max(left + right).'],
  [994, 'rotting-oranges', 'Rotting Oranges', 'medium', 'graphs-traversal', 'core', 1, 4, 'Multi-source BFS starting with all initially rotten cells at minute 0.'],
  [4, 'median-of-two-sorted-arrays', 'Median of Two Sorted Arrays', 'hard', 'binary-search', 'core', 1, 'boss', 'Binary search the cut position on the shorter array so left ≤ right across both halves.'],

  // ---- WEEK 2: Arrays Hard + Prefix/XOR + Sliding Window Counting
  [31, 'next-permutation', 'Next Permutation', 'medium', 'arrays-prefix', 'core', 2, 0, 'Find rightmost ascent pivot, swap with smallest larger suffix item, reverse suffix.'],
  [15, '3sum', '3Sum', 'medium', 'arrays-prefix', 'core', 2, 0, 'Sort once, fix i, sweep two pointers skipping adjacent duplicates.'],
  [128, 'longest-consecutive-sequence', 'Longest Consecutive Sequence', 'medium', 'arrays-prefix', 'core', 2, 1, 'Put values in a Set and only expand streaks from numbers with no (x − 1).'],
  [152, 'maximum-product-subarray', 'Maximum Product Subarray', 'medium', 'arrays-prefix', 'core', 2, 2, 'Track both running min and max (or prefix and suffix products reset on 0).'],
  [424, 'longest-repeating-character-replacement', 'Longest Repeating Character Replacement', 'medium', 'sliding-window', 'core', 2, 3, 'Keep window valid when windowLen − maxFreq ≤ k; maxFreq never needs to shrink.'],
  [992, 'subarrays-with-k-different-integers', 'Subarrays with K Different Integers', 'hard', 'sliding-window', 'core', 2, 4, 'Exact K = atMost(K) − atMost(K − 1) using two standard shrinking windows.'],
  [493, 'reverse-pairs', 'Reverse Pairs', 'hard', 'arrays-prefix', 'core', 2, 'boss', 'Count cross-half pairs with a[i] > 2·a[j] inside merge sort before merging.'],
  [76, 'minimum-window-substring', 'Minimum Window Substring', 'hard', 'sliding-window', 'core', 2, undefined, 'Expand until all required counts are met, then greedily contract left.'],

  // ---- WEEK 3: Binary Search on Answer + Intervals + Heaps
  [33, 'search-in-rotated-sorted-array', 'Search in Rotated Sorted Array', 'medium', 'binary-search', 'core', 3, 0, 'At least one half around mid is always sorted; test whether target sits inside it.'],
  [162, 'find-peak-element', 'Find Peak Element', 'medium', 'binary-search', 'core', 3, 0, 'Follow the rising slope: if nums[mid] < nums[mid+1], a peak exists on the right.'],
  [1011, 'capacity-to-ship-packages-within-d-days', 'Capacity to Ship Packages Within D Days', 'medium', 'binary-search', 'core', 3, 1, 'Search [max(w), sum(w)] with greedy day-packing predicate.'],
  [1552, 'magnetic-force-between-two-balls', 'Magnetic Force Between Two Balls', 'medium', 'binary-search', 'core', 3, 2, 'Aggressive Cows: binary search minimum gap and place balls greedily from left.'],
  [56, 'merge-intervals', 'Merge Intervals', 'medium', 'intervals-greedy', 'core', 3, 3, 'Sort by start time and merge whenever next.start ≤ current.end.'],
  [253, 'meeting-rooms-ii', 'Meeting Rooms II', 'medium', 'intervals-greedy', 'core', 3, 3, 'Min-heap of active end times (or sorted start/end two-pointer sweep).', 'Razorpay'],
  [621, 'task-scheduler', 'Task Scheduler', 'medium', 'heaps-streams', 'core', 3, 4, 'Math formula (maxFreq−1)(n+1)+countMax or max-heap + cooldown queue.'],
  [347, 'top-k-frequent-elements', 'Top K Frequent Elements', 'medium', 'heaps-streams', 'core', 3, 4, 'Bucket sort by frequency in O(n) or size-k min-heap.'],
  [410, 'split-array-largest-sum', 'Split Array Largest Sum', 'hard', 'binary-search', 'core', 3, 'boss', 'Book Allocation: binary search largest subarray sum over [max(nums), sum(nums)].'],
  [295, 'find-median-from-data-stream', 'Find Median from Data Stream', 'hard', 'heaps-streams', 'core', 3, undefined, 'Balance a max-heap (lower half) and min-heap (upper half) within size diff 1.'],

  // ---- WEEK 4: Graphs I (BFS/DFS, Cycles, Topo Sort, Dijkstra)
  [200, 'number-of-islands', 'Number of Islands', 'medium', 'graphs-traversal', 'core', 4, 0, 'Flood-fill each unvisited land cell via BFS/DFS and increment count.'],
  [130, 'surrounded-regions', 'Surrounded Regions', 'medium', 'graphs-traversal', 'core', 4, 0, 'Start DFS/BFS from border O cells to mark safe ones; flip everything else.'],
  [785, 'is-graph-bipartite', 'Is Graph Bipartite?', 'medium', 'graphs-traversal', 'core', 4, 1, '2-color each connected component; any edge connecting equal colors fails.'],
  [210, 'course-schedule-ii', 'Course Schedule II', 'medium', 'graphs-traversal', 'core', 4, 2, 'Kahn’s algorithm with indegrees; cycle exists if output length < numCourses.', 'Groww'],
  [1631, 'path-with-minimum-effort', 'Path With Minimum Effort', 'medium', 'graphs-traversal', 'core', 4, 3, 'Dijkstra where edge relaxation is max(currentEffort, |h1 − h2|).'],
  [787, 'cheapest-flights-within-k-stops', 'Cheapest Flights Within K Stops', 'medium', 'graphs-traversal', 'core', 4, 4, 'BFS/Bellman-Ford layered by stops so cheaper longer paths never overwrite fewer stops.'],
  [743, 'network-delay-time', 'Network Delay Time', 'medium', 'graphs-traversal', 'core', 4, 4, 'Run standard Dijkstra from k and return max shortest distance if all nodes reached.'],
  [127, 'word-ladder', 'Word Ladder', 'hard', 'graphs-traversal', 'core', 4, 'boss', 'BFS over single-letter mutations (or bidirectional BFS) removing visited words early.'],
  [778, 'swim-in-rising-water', 'Swim in Rising Water', 'hard', 'graphs-traversal', 'core', 4, undefined, 'Dijkstra minimizing bottleneck cell height to (n−1, n−1).'],

  // ---- WEEK 5: DP I (1D, Grids, Subsequences, Knapsack)
  [198, 'house-robber', 'House Robber', 'medium', 'dp-foundations', 'core', 5, 0, 'At each house: max(skip = prev1, take = nums[i] + prev2).'],
  [213, 'house-robber-ii', 'House Robber II', 'medium', 'dp-foundations', 'core', 5, 0, 'Circular array splits into max(rob(0..n−2), rob(1..n−1)).'],
  [63, 'unique-paths-ii', 'Unique Paths II', 'medium', 'dp-foundations', 'core', 5, 1, '1D DP row where obstacles zero out ways[c]; otherwise ways[c] += ways[c−1].'],
  [931, 'minimum-falling-path-sum', 'Minimum Falling Path Sum', 'medium', 'dp-foundations', 'core', 5, 1, 'Row DP taking min of the 3 parents above (c−1, c, c+1).'],
  [416, 'partition-equal-subset-sum', 'Partition Equal Subset Sum', 'medium', 'dp-foundations', 'core', 5, 2, '0/1 knapsack reachability for target = sum / 2 iterating sums backward.'],
  [322, 'coin-change', 'Coin Change', 'medium', 'dp-foundations', 'core', 5, 3, 'Unbounded min-coin DP: dp[a] = min(dp[a], 1 + dp[a − coin]).'],
  [518, 'coin-change-ii', 'Coin Change II', 'medium', 'dp-foundations', 'core', 5, 3, 'Loop coins outer and amount inner to count combinations, not permutations.'],
  [494, 'target-sum', 'Target Sum', 'medium', 'dp-foundations', 'core', 5, 4, 'Reduce ± signs to subset count with sum = (total + target) / 2.'],
  [1463, 'cherry-pickup-ii', 'Cherry Pickup II', 'hard', 'dp-foundations', 'core', 5, 'boss', 'Track both robots simultaneously on row r: dp[r][c1][c2] with 9 move pairs.'],
  [2035, 'partition-array-into-two-arrays-to-minimize-sum-difference', 'Partition Array Into Two Arrays to Minimize Sum Difference', 'hard', 'dp-foundations', 'core', 5, undefined, 'Meet-in-the-middle: bucket subset sums by size on each half and binary search.'],

  // ---- WEEK 6: Trees, BSTs & Monotonic Stack / Design
  [236, 'lowest-common-ancestor-of-a-binary-tree', 'Lowest Common Ancestor of a Binary Tree', 'medium', 'trees-bst', 'core', 6, 0, 'Return node if null/p/q; if both subtrees return non-null, current node is LCA.'],
  [863, 'all-nodes-distance-k-in-binary-tree', 'All Nodes Distance K in Binary Tree', 'medium', 'trees-bst', 'core', 6, 0, 'Record parent pointers via DFS, then BFS radially out to distance k.'],
  [105, 'construct-binary-tree-from-preorder-and-inorder-traversal', 'Construct Binary Tree from Preorder and Inorder', 'medium', 'trees-bst', 'core', 6, 1, 'Preorder picks root; O(1) inorder index map splits left and right subtrees.'],
  [98, 'validate-binary-search-tree', 'Validate Binary Search Tree', 'medium', 'trees-bst', 'core', 6, 1, 'Pass strict (low, high) value bounds down recursion (never just parent check).'],
  [979, 'distribute-coins-in-binary-tree', 'Distribute Coins in Binary Tree', 'medium', 'trees-bst', 'core', 6, 2, 'Return excess (val + left + right − 1); sum |left| + |right| moves globally.', 'PhonePe'],
  [402, 'remove-k-digits', 'Remove K Digits', 'medium', 'monotonic-stack', 'core', 6, 3, 'Increasing monotonic stack: pop larger previous digits while k > 0.', 'CRED'],
  [907, 'sum-of-subarray-minimums', 'Sum of Subarray Minimums', 'medium', 'monotonic-stack', 'core', 6, 3, 'Contribution = val × leftDist × rightDist using strict/non-strict prev/next smaller.'],
  [146, 'lru-cache', 'LRU Cache', 'medium', 'monotonic-stack', 'core', 6, 4, 'Hash map pointing to doubly-linked list nodes with sentinel head/tail.', 'Razorpay'],
  [124, 'binary-tree-maximum-path-sum', 'Binary Tree Maximum Path Sum', 'hard', 'trees-bst', 'core', 6, 'boss', 'Clamp negative branches to 0; update global best with val + left + right.'],
  [297, 'serialize-and-deserialize-binary-tree', 'Serialize and Deserialize Binary Tree', 'hard', 'trees-bst', 'core', 6, undefined, 'Preorder with null markers (or level-order) reconstructs uniquely without inorder.'],

  // ---- WEEK 7: Graphs II (DSU, MST, Bridges) & Hard Stack / Deque
  [721, 'accounts-merge', 'Accounts Merge', 'medium', 'graphs-advanced', 'core', 7, 0, 'Union emails belonging to the same account, then group and sort per root.'],
  [1319, 'number-of-operations-to-make-network-connected', 'Number of Operations to Make Network Connected', 'medium', 'graphs-advanced', 'core', 7, 1, 'Need at least n−1 edges; answer equals (connected components − 1).'],
  [947, 'most-stones-removed-with-same-row-or-column', 'Most Stones Removed with Same Row or Column', 'medium', 'graphs-advanced', 'core', 7, 2, 'Union row r with offset column (c + offset); removable = total − components.'],
  [239, 'sliding-window-maximum', 'Sliding Window Maximum', 'hard', 'monotonic-stack', 'core', 7, 3, 'Decreasing monotonic deque of indices; drop expired front and smaller backs.'],
  [42, 'trapping-rain-water', 'Trapping Rain Water', 'hard', 'monotonic-stack', 'core', 7, 4, 'Two pointers tracking leftMax/rightMax (always advance the smaller side).'],
  [84, 'largest-rectangle-in-histogram', 'Largest Rectangle in Histogram', 'hard', 'monotonic-stack', 'core', 7, 'boss', 'Increasing stack of indices; popping computes area using current i and new top.'],
  [827, 'making-a-large-island', 'Making a Large Island', 'hard', 'graphs-advanced', 'core', 7, undefined, 'DSU/label island sizes once, then evaluate flipping each 0 summing unique neighbor IDs.'],
  [1192, 'critical-connections-in-a-network', 'Critical Connections in a Network', 'hard', 'graphs-advanced', 'core', 7, undefined, 'Tarjan’s tin/low arrays: edge (u, v) is a bridge when low[v] > tin[u].'],

  // ---- WEEK 8: DP II (LIS, Strings, Stocks) & Linked List Hard
  [300, 'longest-increasing-subsequence', 'Longest Increasing Subsequence', 'medium', 'dp-advanced', 'core', 8, 0, 'Maintain tails array with lower_bound binary search for O(n log n).'],
  [673, 'number-of-longest-increasing-subsequence', 'Number of Longest Increasing Subsequence', 'medium', 'dp-advanced', 'core', 8, 0, 'Track both len[i] and cnt[i] in O(n²) DP; sum counts matching global max len.'],
  [1143, 'longest-common-subsequence', 'Longest Common Subsequence', 'medium', 'dp-advanced', 'core', 8, 1, '2D match → 1 + diag, else max(up, left); compress to 1D row if desired.'],
  [72, 'edit-distance', 'Edit Distance', 'medium', 'dp-advanced', 'core', 8, 1, 'On mismatch take 1 + min(insert, delete, replace).'],
  [123, 'best-time-to-buy-and-sell-stock-iii', 'Best Time to Buy and Sell Stock III', 'hard', 'dp-advanced', 'core', 8, 2, 'State machine with 4 scalars: buy1, sell1, buy2, sell2 in O(1) space.'],
  [309, 'best-time-to-buy-and-sell-stock-with-cooldown', 'Best Time to Buy and Sell Stock with Cooldown', 'medium', 'dp-advanced', 'core', 8, 2, 'Three states per day: hold, sold (cooldown next), rest.'],
  [138, 'copy-list-with-random-pointer', 'Copy List with Random Pointer', 'medium', 'linked-list', 'core', 8, 3, 'Interleave copy nodes right after originals, wire random pointers, then unzip.'],
  [148, 'sort-list', 'Sort List', 'medium', 'linked-list', 'core', 8, 3, 'Split at slow/fast mid, recurse on both halves, merge sorted lists.'],
  [25, 'reverse-nodes-in-k-group', 'Reverse Nodes in k-Group', 'hard', 'linked-list', 'core', 8, 4, 'Check k nodes remain before reversing in-place and re-attaching tail.'],
  [115, 'distinct-subsequences', 'Distinct Subsequences', 'hard', 'dp-advanced', 'core', 8, 'boss', 'Count ways: skip s[i], plus match s[i] == t[j] transitioning diagonally.'],
  [460, 'lfu-cache', 'LFU Cache', 'hard', 'monotonic-stack', 'core', 8, undefined, 'Key→node map + freq→DLL map + tracked minFreq incremented only when empty.'],

  // ---- WEEK 9: Advanced (MCM DP, Tries, Backtracking, KMP)
  [139, 'word-break', 'Word Break', 'medium', 'dp-advanced', 'core', 9, 0, 'Boolean dp[i] true if any dp[j] is true and s[j..i) is in dictionary set.'],
  [131, 'palindrome-partitioning', 'Palindrome Partitioning', 'medium', 'backtracking-bits', 'core', 9, 0, 'Backtrack split points only when s[start..end] is a palindrome (precompute table).'],
  [208, 'implement-trie-prefix-tree', 'Implement Trie (Prefix Tree)', 'medium', 'tries-strings', 'core', 9, 1, 'Node with 26-slot children array/map and isEnd flag for insert/search/startsWith.'],
  [421, 'maximum-xor-of-two-numbers-in-an-array', 'Maximum XOR of Two Numbers in an Array', 'medium', 'tries-strings', 'core', 9, 1, 'Insert bits MSB→LSB in a binary trie and greedily walk the opposite bit.'],
  [40, 'combination-sum-ii', 'Combination Sum II', 'medium', 'backtracking-bits', 'core', 9, 2, 'Sort candidates; skip duplicate values at the same recursion depth (i > start).'],
  [79, 'word-search', 'Word Search', 'medium', 'backtracking-bits', 'core', 9, 2, 'DFS with in-place visited sentinel restored on backtrack; prune early on freq.'],
  [1547, 'minimum-cost-to-cut-a-stick', 'Minimum Cost to Cut a Stick', 'hard', 'dp-advanced', 'core', 9, 3, 'Pad cuts with [0, n], sort, run interval DP over cut indices [l, r].'],
  [28, 'find-the-index-of-the-first-occurrence-in-a-string', 'Find the Index of the First Occurrence (KMP)', 'medium', 'tries-strings', 'core', 9, 4, 'Build LPS prefix array once so mismatches never move the haystack pointer back.'],
  [1392, 'longest-happy-prefix', 'Longest Happy Prefix', 'hard', 'tries-strings', 'core', 9, 4, 'Compute KMP LPS array on s; answer is s.slice(0, lps[n − 1]).'],
  [312, 'burst-balloons', 'Burst Balloons', 'hard', 'dp-advanced', 'core', 9, 'boss', 'Think in reverse: choose the LAST balloon k to burst inside open interval (l, r).'],
  [51, 'n-queens', 'N-Queens', 'hard', 'backtracking-bits', 'core', 9, undefined, 'Row-by-row backtracking with O(1) col, (r−c), and (r+c) diagonal sets.'],
  [214, 'shortest-palindrome', 'Shortest Palindrome', 'hard', 'tries-strings', 'core', 9, undefined, 'Run KMP LPS on (s + "#" + reverse(s)) to find longest palindromic prefix.'],

  // ---- WEEK 10: Greedy + Heaps Hard + Bit Tricks
  [45, 'jump-game-ii', 'Jump Game II', 'medium', 'intervals-greedy', 'core', 10, 0, 'Track BFS-like jump layers via currentEnd and farthest reachable index.'],
  [435, 'non-overlapping-intervals', 'Non-overlapping Intervals', 'medium', 'intervals-greedy', 'core', 10, 1, 'Sort by end time and greedily keep earliest-ending non-overlapping intervals.'],
  [135, 'candy', 'Candy', 'hard', 'intervals-greedy', 'core', 10, 2, 'Two passes: enforce left neighbor slope, then right neighbor taking max.'],
  [23, 'merge-k-sorted-lists', 'Merge k Sorted Lists', 'hard', 'heaps-streams', 'core', 10, 3, 'Min-heap of current list heads (or pairwise divide-and-conquer merge).'],
  [260, 'single-number-iii', 'Single Number III', 'medium', 'backtracking-bits', 'core', 10, 4, 'XOR all to get a^b, split numbers by lowest set bit (xor & −xor).'],
  [29, 'divide-two-integers', 'Divide Two Integers', 'medium', 'backtracking-bits', 'core', 10, 4, 'Subtract largest shifted divisor (d << k) repeatedly using long/negative space.'],
  [282, 'expression-add-operators', 'Expression Add Operators', 'hard', 'backtracking-bits', 'core', 10, 'boss', 'Carry last signed operand so multiplication can undo previous add/sub before applying.'],
  [269, 'alien-dictionary', 'Alien Dictionary', 'hard', 'graphs-traversal', 'core', 10, undefined, 'Build directed edges from first differing char of adjacent words, then topo sort.'],

  // ---- WEEK 11: Blind Timed Sets (pattern hidden in UI)
  [1248, 'count-number-of-nice-subarrays', 'Count Number of Nice Subarrays', 'medium', 'sliding-window', 'core', 11, 0, 'atMost(k odd) − atMost(k − 1 odd), or prefix odd count map.'],
  [802, 'find-eventual-safe-states', 'Find Eventual Safe States', 'medium', 'graphs-traversal', 'core', 11, 1, 'Reverse edges and run Kahn’s topo sort, or 3-color cycle detection DFS.'],
  [662, 'maximum-width-of-binary-tree', 'Maximum Width of Binary Tree', 'medium', 'trees-bst', 'core', 11, 2, 'Level-order BFS storing heap index normalized by subtracting level start index.'],
  [1043, 'partition-array-for-maximum-sum', 'Partition Array for Maximum Sum', 'medium', 'dp-advanced', 'core', 11, 3, 'Try block lengths 1..k ending at i tracking running block max.'],
  [1584, 'min-cost-to-connect-all-points', 'Min Cost to Connect All Points', 'medium', 'graphs-advanced', 'core', 11, 4, 'Prim’s MST in O(n²) without materializing all edges for dense Manhattan graph.'],
  [37, 'sudoku-solver', 'Sudoku Solver', 'hard', 'backtracking-bits', 'core', 11, 'boss', 'Track row/col/box 9-bit masks for O(1) validity checks during backtracking.'],

  // ---- WEEK 12: Fintech Timed Sets (Razorpay / PhonePe / CRED / Groww)
  [901, 'online-stock-span', 'Online Stock Span', 'medium', 'monotonic-stack', 'core', 12, 0, 'Decreasing monotonic stack storing (price, accumulatedSpan).', 'Groww'],
  [355, 'design-twitter', 'Design Twitter', 'medium', 'heaps-streams', 'core', 12, 1, 'Per-user tweet list with global timestamp; k-way merge top 10 with max-heap.', 'Razorpay'],
  [153, 'find-minimum-in-rotated-sorted-array', 'Find Minimum in Rotated Sorted Array', 'medium', 'binary-search', 'core', 12, 2, 'Compare nums[mid] against nums[hi]; shrink right if mid ≤ hi, else go right.'],
  [1092, 'shortest-common-supersequence', 'Shortest Common Supersequence', 'hard', 'dp-advanced', 'core', 12, 3, 'Walk back through the LCS DP table emitting unmatched chars before shared ones.'],
  [132, 'palindrome-partitioning-ii', 'Palindrome Partitioning II', 'hard', 'dp-advanced', 'core', 12, 4, 'Precompute palindrome table, then 1D min-cuts DP over prefixes.'],
  [1707, 'maximum-xor-with-an-element-from-array', 'Maximum XOR With an Element From Array', 'hard', 'tries-strings', 'core', 12, 'boss', 'Sort nums and offline queries by limit; insert ≤ limit into binary trie before querying.'],

  // ---- WEEK 13: Interview Simulation & Final Polish
  [1423, 'maximum-points-you-can-obtain-from-cards', 'Maximum Points You Can Obtain from Cards', 'medium', 'sliding-window', 'core', 13, 0, 'Pick k cards from ends = minimize contiguous middle window of length n − k.'],
  [987, 'vertical-order-traversal-of-a-binary-tree', 'Vertical Order Traversal of a Binary Tree', 'hard', 'trees-bst', 'core', 13, 1, 'DFS/BFS recording (col, row, val); sort by col → row → val.', 'CRED'],
  [44, 'wildcard-matching', 'Wildcard Matching', 'hard', 'dp-advanced', 'core', 13, 2, '2D DP where "*" matches empty (dp[i][j−1]) or one more char (dp[i−1][j]).'],
  [85, 'maximal-rectangle', 'Maximal Rectangle', 'hard', 'monotonic-stack', 'core', 13, 3, 'Accumulate consecutive-1 column heights per row and call Histogram LC 84.'],
  [155, 'min-stack', 'Min Stack', 'medium', 'monotonic-stack', 'core', 13, 4, 'Store (val, minSoFar) pairs (or encoded delta) for O(1) getMin.', 'PhonePe'],

  // ---- EXTRA STRIVER MEDIUM/HARDS (hidden behind toggle on /weeks/dsa)
  [18, '4sum', '4Sum', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Two outer loops + two-pointer sweep with long arithmetic and duplicate skips.'],
  [54, 'spiral-matrix', 'Spiral Matrix', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Peel four shrinking boundaries (top, bottom, left, right) with bounds guards.'],
  [73, 'set-matrix-zeroes', 'Set Matrix Zeroes', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Reuse row 0 and col 0 as marker arrays with one extra col0 flag.'],
  [48, 'rotate-image', 'Rotate Image', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Transpose across main diagonal, then reverse every row in place.'],
  [75, 'sort-colors', 'Sort Colors', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Dutch National Flag: three pointers low, mid, high swapping 0s left and 2s right.'],
  [53, 'maximum-subarray', 'Maximum Subarray', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Kadane: reset running sum when it drops below 0.'],
  [229, 'majority-element-ii', 'Majority Element II', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Extended Boyer-Moore with 2 candidates, then verify counts > n/3.'],
  [88, 'merge-sorted-array', 'Merge Sorted Array', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Fill nums1 from the back using the larger tail of both arrays.'],
  [1004, 'max-consecutive-ones-iii', 'Max Consecutive Ones III', 'medium', 'sliding-window', 'extra', 2, undefined, 'Expand right counting zeros; shrink left while zeros > k.'],
  [1358, 'number-of-substrings-containing-all-three-characters', 'Number of Substrings Containing All Three Characters', 'medium', 'sliding-window', 'extra', 2, undefined, 'Track last seen indices of a, b, c; add 1 + min(lastA, lastB, lastC) per position.'],
  [930, 'binary-subarrays-with-sum', 'Binary Subarrays With Sum', 'medium', 'sliding-window', 'extra', 2, undefined, 'atMost(goal) − atMost(goal − 1) in O(1) space.'],
  [81, 'search-in-rotated-sorted-array-ii', 'Search in Rotated Sorted Array II', 'medium', 'binary-search', 'extra', 3, undefined, 'Shrink both ends by 1 when nums[lo] == nums[mid] == nums[hi].'],
  [74, 'search-a-2d-matrix', 'Search a 2D Matrix', 'medium', 'binary-search', 'extra', 3, undefined, 'Flatten logically to 1D sorted array using mid / cols and mid % cols.'],
  [240, 'search-a-2d-matrix-ii', 'Search a 2D Matrix II', 'medium', 'binary-search', 'extra', 3, undefined, 'Start at top-right corner; move down if smaller, left if larger.'],
  [1482, 'minimum-number-of-days-to-make-m-bouquets', 'Minimum Number of Days to Make m Bouquets', 'medium', 'binary-search', 'extra', 3, undefined, 'Binary search day counting consecutive bloomed runs of length k.'],
  [1283, 'find-the-smallest-divisor-given-a-threshold', 'Find the Smallest Divisor Given a Threshold', 'medium', 'binary-search', 'extra', 3, undefined, 'Binary search divisor in [1, max(nums)] summing ceil(x / d).'],
  [1901, 'find-a-peak-element-ii', 'Find a Peak Element II', 'medium', 'binary-search', 'extra', 3, undefined, 'Binary search columns, find max row inside mid col, step toward larger neighbor.'],
  [57, 'insert-interval', 'Insert Interval', 'medium', 'intervals-greedy', 'extra', 3, undefined, 'Emit before, merge all overlapping into newInterval, then emit after.'],
  [846, 'hand-of-straights', 'Hand of Straights', 'medium', 'intervals-greedy', 'extra', 10, undefined, 'Count frequencies sorted; always start a consecutive group at smallest remaining card.'],
  [678, 'valid-parenthesis-string', 'Valid Parenthesis String', 'medium', 'intervals-greedy', 'extra', 10, undefined, 'Track [minOpen, maxOpen] range clamping minOpen ≥ 0; reject if maxOpen < 0.'],
  [503, 'next-greater-element-ii', 'Next Greater Element II', 'medium', 'monotonic-stack', 'extra', 6, undefined, 'Iterate 0..2n−1 modulo n with decreasing monotonic stack.'],
  [735, 'asteroid-collision', 'Asteroid Collision', 'medium', 'monotonic-stack', 'extra', 6, undefined, 'Resolve collisions only when stack top > 0 and incoming asteroid < 0.'],
  [2104, 'sum-of-subarray-ranges', 'Sum of Subarray Ranges', 'medium', 'monotonic-stack', 'extra', 6, undefined, 'Sum of subarray maximums minus sum of subarray minimums.'],
  [142, 'linked-list-cycle-ii', 'Linked List Cycle II', 'medium', 'linked-list', 'extra', 8, undefined, 'Floyd slow/fast meet, then reset one pointer to head moving 1 step each.'],
  [19, 'remove-nth-node-from-end-of-list', 'Remove Nth Node From End of List', 'medium', 'linked-list', 'extra', 8, undefined, 'Advance fast n+1 steps ahead of slow using a dummy head.'],
  [2, 'add-two-numbers', 'Add Two Numbers', 'medium', 'linked-list', 'extra', 8, undefined, 'Single loop with carry while l1 || l2 || carry.'],
  [61, 'rotate-list', 'Rotate List', 'medium', 'linked-list', 'extra', 8, undefined, 'Connect tail to head forming a ring, then break at (len − k % len).'],
  [199, 'binary-tree-right-side-view', 'Binary Tree Right Side View', 'medium', 'trees-bst', 'extra', 6, undefined, 'DFS visiting right before left; record first node seen at each depth.'],
  [114, 'flatten-binary-tree-to-linked-list', 'Flatten Binary Tree to Linked List', 'medium', 'trees-bst', 'extra', 6, undefined, 'Reverse preorder (right, left, root) maintaining a prev pointer.'],
  [173, 'binary-search-tree-iterator', 'Binary Search Tree Iterator', 'medium', 'trees-bst', 'extra', 6, undefined, 'Explicit stack storing left spine; push right child’s left spine on next().'],
  [99, 'recover-binary-search-tree', 'Recover Binary Search Tree', 'medium', 'trees-bst', 'extra', 6, undefined, 'Inorder traversal spotting 1 or 2 inversions; swap first violation with last.'],
  [230, 'kth-smallest-element-in-a-bst', 'Kth Smallest Element in a BST', 'medium', 'trees-bst', 'extra', 6, undefined, 'Iterative/recursive inorder traversal stopping at the k-th emitted node.'],
  [547, 'number-of-provinces', 'Number of Provinces', 'medium', 'graphs-traversal', 'extra', 4, undefined, 'Count connected components via DFS/DSU across the adjacency matrix.'],
  [1091, 'shortest-path-in-binary-matrix', 'Shortest Path in Binary Matrix', 'medium', 'graphs-traversal', 'extra', 4, undefined, '8-directional unweighted BFS returning distance on first arrival.'],
  [1976, 'number-of-ways-to-arrive-at-destination', 'Number of Ways to Arrive at Destination', 'medium', 'graphs-traversal', 'extra', 4, undefined, 'Dijkstra maintaining ways[v] reset on strictly shorter, added on equal distance.'],
  [1334, 'find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance', 'Find the City With Smallest Neighbors at Threshold', 'medium', 'graphs-traversal', 'extra', 4, undefined, 'Floyd-Warshall all-pairs shortest paths (n ≤ 100), breaking ties to largest city.'],
  [120, 'triangle', 'Triangle', 'medium', 'dp-foundations', 'extra', 5, undefined, 'Bottom-up 1D DP from last row upward: dp[j] = tri[i][j] + min(dp[j], dp[j+1]).'],
  [62, 'unique-paths', 'Unique Paths', 'medium', 'dp-foundations', 'extra', 5, undefined, '1D DP row or combinatorics C(m+n−2, m−1).'],
  [368, 'largest-divisible-subset', 'Largest Divisible Subset', 'medium', 'dp-advanced', 'extra', 8, undefined, 'Sort then run LIS-style DP checking nums[i] % nums[j] == 0 with parent links.'],
  [1048, 'longest-string-chain', 'Longest String Chain', 'medium', 'dp-advanced', 'extra', 8, undefined, 'Sort by length; hash map best chain deleting one char per word.'],
  [516, 'longest-palindromic-subsequence', 'Longest Palindromic Subsequence', 'medium', 'dp-advanced', 'extra', 8, undefined, 'Run LCS between s and reverse(s).'],
  [188, 'best-time-to-buy-and-sell-stock-iv', 'Best Time to Buy and Sell Stock IV', 'hard', 'dp-advanced', 'extra', 8, undefined, 'Generalized buy[t]/sell[t] arrays for at most k transactions.'],
  [714, 'best-time-to-buy-and-sell-stock-with-transaction-fee', 'Best Time to Buy and Sell Stock with Transaction Fee', 'medium', 'dp-advanced', 'extra', 8, undefined, 'Two states (hold, cash) subtracting fee when selling.'],
  [22, 'generate-parentheses', 'Generate Parentheses', 'medium', 'backtracking-bits', 'extra', 9, undefined, 'Add "(" if open < n; add ")" only if close < open.'],
  [90, 'subsets-ii', 'Subsets II', 'medium', 'backtracking-bits', 'extra', 9, undefined, 'Sort and skip duplicates when i > start at the same loop level.'],
  [39, 'combination-sum', 'Combination Sum', 'medium', 'backtracking-bits', 'extra', 9, undefined, 'Reuse index i on take (unbounded) and advance to i+1 on skip.'],
  [17, 'letter-combinations-of-a-phone-number', 'Letter Combinations of a Phone Number', 'medium', 'backtracking-bits', 'extra', 9, undefined, 'Recursive/BFS Cartesian product over digit→letter map.'],
  [50, 'powx-n', 'Pow(x, n)', 'medium', 'backtracking-bits', 'extra', 9, undefined, 'Binary exponentiation in long exponent space squaring x when shifting bits.'],
  [137, 'single-number-ii', 'Single Number II', 'medium', 'backtracking-bits', 'extra', 10, undefined, 'Count bit occurrences mod 3 across all 32 positions (or ones/twos masks).'],
  [78, 'subsets', 'Subsets', 'medium', 'backtracking-bits', 'extra', 10, undefined, 'Pick/skip recursion or enumerate bitmasks 0..(1<<n)−1.'],
  [5, 'longest-palindromic-substring', 'Longest Palindromic Substring', 'medium', 'tries-strings', 'extra', 9, undefined, 'Expand around all 2n−1 odd/even centers in O(1) space.'],
  [151, 'reverse-words-in-a-string', 'Reverse Words in a String', 'medium', 'tries-strings', 'extra', 9, undefined, 'Split/trim tokens and reverse, or two-pass in-place reversal.'],
  [921, 'minimum-add-to-make-parentheses-valid', 'Minimum Add to Make Parentheses Valid', 'medium', 'tries-strings', 'extra', 9, undefined, 'Track unmatched open count and unmatched closing deficit in one pass.'],

  // ---- STITCHED NEETCODE 150 + STRIVER A2Z MUST-DO MEDIUM/HARDS (zero Easy boilerplate)
  // Arrays / Hashing / Prefix
  [49, 'group-anagrams', 'Group Anagrams', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Bucket words by 26-char frequency signature string (faster than sorting).'],
  [238, 'product-of-array-except-self', 'Product of Array Except Self', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'One prefix product pass left→right, then multiply suffix product right→left in O(1) extra.'],
  [36, 'valid-sudoku', 'Valid Sudoku', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Track 9 row, col, and 3×3 box bitmasks ((r/3)*3 + c/3) in one scan.'],
  [271, 'encode-and-decode-strings', 'Encode and Decode Strings', 'medium', 'arrays-prefix', 'extra', 2, undefined, 'Length-prefix each token as "<len>#<str>" so arbitrary delimiters never collide.'],
  // Sliding Window / Two Pointers
  [167, 'two-sum-ii-input-array-is-sorted', 'Two Sum II (Sorted)', 'medium', 'sliding-window', 'extra', 2, undefined, 'Converging left/right pointers: drop right if sum > target, advance left if smaller.'],
  [11, 'container-with-most-water', 'Container With Most Water', 'medium', 'sliding-window', 'extra', 2, undefined, 'Area = min(h[l], h[r]) × (r − l); always advance the shorter wall inward.'],
  [567, 'permutation-in-string', 'Permutation in String', 'medium', 'sliding-window', 'extra', 2, undefined, 'Fixed-size window of length s1 tracking 26-char freq matches counter.'],
  // Binary Search / Design
  [981, 'time-based-key-value-store', 'Time Based Key-Value Store', 'medium', 'binary-search', 'extra', 3, undefined, 'Per-key append-only (timestamp, value) list; binary search rightmost ≤ query ts.'],
  // Intervals / Greedy
  [55, 'jump-game', 'Jump Game', 'medium', 'intervals-greedy', 'extra', 10, undefined, 'Track farthest reachable index; fail immediately if i > farthest.'],
  [134, 'gas-station', 'Gas Station', 'medium', 'intervals-greedy', 'extra', 10, undefined, 'If total gas ≥ total cost, reset start candidate to i+1 whenever tank dips < 0.'],
  [763, 'partition-labels', 'Partition Labels', 'medium', 'intervals-greedy', 'extra', 10, undefined, 'Record last index of each char; cut partition whenever i == current maxLast.'],
  [1851, 'minimum-interval-to-include-each-query', 'Minimum Interval to Include Each Query', 'hard', 'intervals-greedy', 'extra', 10, undefined, 'Sort intervals and queries; push starting intervals into min-heap by length, pop expired.'],
  // Heaps / Streams
  [973, 'k-closest-points-to-origin', 'K Closest Points to Origin', 'medium', 'heaps-streams', 'extra', 3, undefined, 'Size-k max-heap keyed by squared distance x² + y² (or quickselect in avg O(n)).'],
  [215, 'kth-largest-element-in-an-array', 'Kth Largest Element in an Array', 'medium', 'heaps-streams', 'extra', 3, undefined, 'Size-k min-heap in O(n log k) or Hoare/3-way quickselect in average O(n).'],
  [703, 'kth-largest-element-in-a-stream', 'Kth Largest Element in a Stream', 'medium', 'heaps-streams', 'extra', 3, undefined, 'Keep a min-heap capped at size k; heap top is always the k-th largest.'],
  // Monotonic Stack / Design
  [739, 'daily-temperatures', 'Daily Temperatures', 'medium', 'monotonic-stack', 'extra', 6, undefined, 'Decreasing monotonic stack of indices; pop while today’s temp > stack top.'],
  [853, 'car-fleet', 'Car Fleet', 'medium', 'monotonic-stack', 'extra', 6, undefined, 'Sort by position descending; count a new fleet when arrival time > previous max time.'],
  [150, 'evaluate-reverse-polish-notation', 'Evaluate Reverse Polish Notation', 'medium', 'monotonic-stack', 'extra', 6, undefined, 'Push operands; on operator pop b then a and push Math.trunc(a op b).'],
  // Linked List
  [143, 'reorder-list', 'Reorder List', 'medium', 'linked-list', 'extra', 8, undefined, 'Find mid with slow/fast, reverse second half in place, then interleave nodes.'],
  [287, 'find-the-duplicate-number', 'Find the Duplicate Number', 'medium', 'linked-list', 'extra', 8, undefined, 'Treat indices as next pointers and run Floyd cycle entry detection in O(1) space.'],
  [328, 'odd-even-linked-list', 'Odd Even Linked List', 'medium', 'linked-list', 'extra', 8, undefined, 'Maintain separate odd and even tails, then attach oddTail.next = evenHead.'],
  // Trees & BSTs
  [102, 'binary-tree-level-order-traversal', 'Binary Tree Level Order Traversal', 'medium', 'trees-bst', 'extra', 6, undefined, 'BFS queue draining levelSize nodes per iteration into each level bucket.'],
  [103, 'binary-tree-zigzag-level-order-traversal', 'Binary Tree Zigzag Level Order Traversal', 'medium', 'trees-bst', 'extra', 6, undefined, 'Standard level-order BFS writing into index i or (len − 1 − i) on odd levels.'],
  [1448, 'count-good-nodes-in-binary-tree', 'Count Good Nodes in Binary Tree', 'medium', 'trees-bst', 'extra', 6, undefined, 'Pass running pathMax down DFS; increment when node.val ≥ pathMax.'],
  [106, 'construct-binary-tree-from-inorder-and-postorder-traversal', 'Construct Binary Tree from Inorder & Postorder', 'medium', 'trees-bst', 'extra', 6, undefined, 'Pop root from end of postorder; build RIGHT subtree before LEFT subtree.'],
  [235, 'lowest-common-ancestor-of-a-binary-search-tree', 'Lowest Common Ancestor of a BST', 'medium', 'trees-bst', 'extra', 6, undefined, 'Walk down iteratively until p and q split across node.val (or match it).'],
  [450, 'delete-node-in-a-bst', 'Delete Node in a BST', 'medium', 'trees-bst', 'extra', 6, undefined, 'If two children, copy inorder successor value (right.min) then delete successor.'],
  [1008, 'construct-binary-search-tree-from-preorder-traversal', 'Construct BST from Preorder Traversal', 'medium', 'trees-bst', 'extra', 6, undefined, 'Recurse with upper bound only advancing global preorder index while val < bound.'],
  [222, 'count-complete-tree-nodes', 'Count Complete Tree Nodes', 'medium', 'trees-bst', 'extra', 6, undefined, 'Compare leftmost and rightmost heights; if equal return (1 << h) − 1 in O(log² n).'],
  [653, 'two-sum-iv-input-is-a-bst', 'Two Sum IV - Input is a BST', 'medium', 'trees-bst', 'extra', 6, undefined, 'Two BST iterators (ascending next + descending before) doing two-pointer sweep.'],
  // Graphs I: BFS, DFS, Topo, Dijkstra
  [542, '01-matrix', '01 Matrix', 'medium', 'graphs-traversal', 'extra', 4, undefined, 'Multi-source BFS seeding all 0 cells simultaneously at distance 0.'],
  [133, 'clone-graph', 'Clone Graph', 'medium', 'graphs-traversal', 'extra', 4, undefined, 'DFS/BFS memoizing original→clone map before recursing into neighbors.'],
  [695, 'max-area-of-island', 'Max Area of Island', 'medium', 'graphs-traversal', 'extra', 4, undefined, 'DFS/BFS returning 1 + sum of 4-directional land neighbors, marking visited in place.'],
  [417, 'pacific-atlantic-water-flow', 'Pacific Atlantic Water Flow', 'medium', 'graphs-traversal', 'extra', 4, undefined, 'Reverse flow: DFS uphill from both ocean borders and intersect reachable sets.'],
  [207, 'course-schedule', 'Course Schedule', 'medium', 'graphs-traversal', 'extra', 4, undefined, 'Detect directed cycle via Kahn indegree queue or 3-color DFS (visiting vs done).'],
  // Graphs II: DSU, MST, Eulerian, Hard
  [684, 'redundant-connection', 'Redundant Connection', 'medium', 'graphs-advanced', 'extra', 7, undefined, 'Process edges in order with DSU; first edge whose endpoints already share a root.'],
  [261, 'graph-valid-tree', 'Graph Valid Tree', 'medium', 'graphs-advanced', 'extra', 7, undefined, 'Valid tree iff exactly n − 1 edges and zero cycles (1 connected component).'],
  [323, 'number-of-connected-components-in-an-undirected-graph', 'Number of Connected Components', 'medium', 'graphs-advanced', 'extra', 7, undefined, 'Start count at n and decrement on each successful DSU union across edges.'],
  [332, 'reconstruct-itinerary', 'Reconstruct Itinerary', 'hard', 'graphs-advanced', 'extra', 7, undefined, 'Hierholzer’s Eulerian path: sort adjacency reverse/min-heap, postorder append & reverse.'],
  [126, 'word-ladder-ii', 'Word Ladder II', 'hard', 'graphs-advanced', 'extra', 7, undefined, 'BFS to build shortest-distance DAG parents, then backtrack from endWord to beginWord.'],
  // DP I: 1D, Grids, Knapsack
  [64, 'minimum-path-sum', 'Minimum Path Sum', 'medium', 'dp-foundations', 'extra', 5, undefined, '1D rolling row: dp[c] = grid[r][c] + min(dp[c], dp[c−1]).'],
  [91, 'decode-ways', 'Decode Ways', 'medium', 'dp-foundations', 'extra', 5, undefined, 'dp[i] adds dp[i−1] if 1-digit nonzero and dp[i−2] if 2-digit in [10, 26].'],
  [647, 'palindromic-substrings', 'Palindromic Substrings', 'medium', 'dp-foundations', 'extra', 5, undefined, 'Expand outward around all 2n−1 odd and even centers counting matches.'],
  // DP II: Advanced, Strings, Stocks, Matrix
  [122, 'best-time-to-buy-and-sell-stock-ii', 'Best Time to Buy and Sell Stock II', 'medium', 'dp-advanced', 'extra', 8, undefined, 'Sum every positive day-over-day delta max(0, prices[i] − prices[i−1]).'],
  [583, 'delete-operation-for-two-strings', 'Delete Operation for Two Strings', 'medium', 'dp-advanced', 'extra', 8, undefined, 'Minimum deletions = m + n − 2 × LCS(word1, word2).'],
  [1312, 'minimum-insertion-steps-to-make-a-string-palindrome', 'Minimum Insertion Steps for Palindrome', 'hard', 'dp-advanced', 'extra', 8, undefined, 'Minimum insertions = n − LPS(s) where LPS(s) = LCS(s, reverse(s)).'],
  [97, 'interleaving-string', 'Interleaving String', 'medium', 'dp-advanced', 'extra', 8, undefined, '2D/1D DP: dp[i][j] true if s1[i−1] or s2[j−1] matches s3[i+j−1] from valid prev.'],
  [329, 'longest-increasing-path-in-a-matrix', 'Longest Increasing Path in a Matrix', 'hard', 'dp-advanced', 'extra', 8, undefined, 'DFS + memoization over strictly increasing neighbors (DAG guarantees no cycles).'],
  [10, 'regular-expression-matching', 'Regular Expression Matching', 'hard', 'dp-advanced', 'extra', 9, undefined, 'For "x*": skip pair (dp[i][j−2]) or consume one matching char (dp[i−1][j]).'],
  [241, 'different-ways-to-add-parentheses', 'Different Ways to Add Parentheses', 'medium', 'dp-advanced', 'extra', 9, undefined, 'Divide-and-conquer split at every operator with memoized substring result lists.'],
  // Backtracking & Bits
  [46, 'permutations', 'Permutations', 'medium', 'backtracking-bits', 'extra', 9, undefined, 'Swap index start with i ∈ [start..n−1], recurse, then swap back (or used[] mask).'],
  [216, 'combination-sum-iii', 'Combination Sum III', 'medium', 'backtracking-bits', 'extra', 9, undefined, 'Backtrack digits 1..9 pruning when remaining count == 0 or sum < 0.'],
  [371, 'sum-of-two-integers', 'Sum of Two Integers', 'medium', 'backtracking-bits', 'extra', 10, undefined, 'Iterate (a, b) = (a ^ b, (a & b) << 1) until carry b becomes 0.'],
  [43, 'multiply-strings', 'Multiply Strings', 'medium', 'backtracking-bits', 'extra', 10, undefined, 'Accumulate grade-school digit products into pos[i + j + 1] with carry into pos[i + j].'],
  // Tries & Advanced Strings
  [211, 'design-add-and-search-words-data-structure', 'Design Add and Search Words', 'medium', 'tries-strings', 'extra', 9, undefined, 'Trie where "." branches recursively across all existing children at that depth.'],
  [212, 'word-search-ii', 'Word Search II', 'hard', 'tries-strings', 'extra', 9, undefined, 'Build Trie of words once, DFS board pruning dead branches and deleting matched leaves.'],
  [686, 'repeated-string-match', 'Repeated String Match', 'medium', 'tries-strings', 'extra', 9, undefined, 'Repeat a until len ≥ len(b); test KMP/Rabin-Karp on repeat k and k + 1 only.'],
]

export const DSA_PROBLEMS: DsaProblem[] = SEEDS.map(([lcNumber, slug, title, difficulty, pattern, tier, week, slot, approachHint, company]) => {
  const inNc = NEETCODE_150.has(lcNumber)
  const ncOnly = NEETCODE_ONLY_EXTRA.has(lcNumber)
  const source: DsaSource = inNc && !ncOnly ? 'both' : inNc ? 'neetcode' : 'striver'
  const targetMin = difficulty === 'hard' || slot === 'boss' ? 40 : DESIGN_MEDIUM_NUMS.has(lcNumber) ? 30 : 25
  return {
    id: `lc-${lcNumber}`,
    lcNumber,
    slug,
    title,
    difficulty,
    pattern,
    tier,
    week,
    ...(typeof slot === 'number' ? { daySlot: slot } : {}),
    ...(slot === 'boss' ? { boss: true } : {}),
    approachHint: approachHint ?? '',
    ...(company ? { company } : {}),
    source,
    targetMin,
    complexity: DEFAULT_COMPLEXITY[pattern],
    isAdvanced: !FOUNDATIONAL_PATTERNS.has(pattern),
  }
})

export const DSA_PROBLEM_BY_SLUG = new Map(DSA_PROBLEMS.map((p) => [p.slug, p]))
export const DSA_PROBLEM_BY_LC = new Map(DSA_PROBLEMS.map((p) => [p.lcNumber, p]))
export const problemUrl = (p: Pick<DsaProblem, 'slug'>) => leetcodeUrl(p.slug)
