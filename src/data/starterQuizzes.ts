import { Quiz } from '../types/quiz';

export const STARTER_QUIZZES: Quiz[] = [
  {
    id: 'starter_cs_algorithms',
    creatorId: 'prepdeck_starter',
    creatorName: 'Mohiraj Das',
    title: 'Data Structures & Algorithm Complexity',
    description:
      'Practice core Big-O runtime bounds, graph traversal properties, and tree invariants for technical interviews.',
    subject: 'Computer Science',
    difficulty: 'Intermediate',
    visibility: 'public',
    timeLimitMinutes: 8,
    questionCount: 5,
    totalAttempts: 0,
    isStarter: true,
    questions: [
      {
        id: 'cs_1',
        prompt: 'What is the worst-case time complexity of searching for a key in a balanced binary search tree (e.g., AVL or Red-Black tree) with n nodes?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 1,
        explanation:
          'Balanced BSTs maintain O(log n) height, so each comparison halves the remaining search space.',
      },
      {
        id: 'cs_2',
        prompt: 'Which graph traversal algorithm guarantees finding the shortest path in terms of edge count on an unweighted graph?',
        options: [
          'Depth-First Search (DFS)',
          'Breadth-First Search (BFS)',
          'Topological Sort',
          'Prim’s Algorithm',
        ],
        correctIndex: 1,
        explanation:
          'BFS explores vertices layer by layer in increasing distance from the source, guaranteeing the minimum edge count.',
      },
      {
        id: 'cs_3',
        prompt: 'In a min-heap represented as a zero-indexed array, what is the index of the left child of a node at index i?',
        options: ['2i', '2i + 1', '2i + 2', 'floor((i - 1) / 2)'],
        correctIndex: 1,
        explanation:
          'In a 0-indexed binary heap, node i has left child at 2i + 1, right child at 2i + 2, and parent at floor((i - 1) / 2).',
      },
      {
        id: 'cs_4',
        prompt: 'Which sorting algorithm has O(n log n) worst-case time complexity and is stable by default?',
        options: ['Quicksort', 'Heapsort', 'Merge Sort', 'Selection Sort'],
        correctIndex: 2,
        explanation:
          'Merge Sort divides and merges in O(n log n) worst-case time while preserving the relative order of equal elements.',
      },
      {
        id: 'cs_5',
        prompt: 'Which data structure supports both O(1) average lookup and O(1) eviction of the least recently used item when combined together?',
        options: [
          'Hash Map + Doubly Linked List',
          'Stack + Priority Queue',
          'Trie + Adjacency Matrix',
          'Circular Buffer + Binary Search Tree',
        ],
        correctIndex: 0,
        explanation:
          'An LRU cache pairs a hash map (for O(1) node lookup) with a doubly linked list (for O(1) recency reordering and tail eviction).',
      },
    ],
  },
  {
    id: 'starter_biology_cellular',
    creatorId: 'prepdeck_starter',
    creatorName: 'Mohiraj Das',
    title: 'Cellular Energetics & Physiology',
    description:
      'Review ATP synthesis pathways, oxygen-hemoglobin binding shifts, and membrane transport mechanisms.',
    subject: 'Biology',
    difficulty: 'Beginner',
    visibility: 'public',
    timeLimitMinutes: 6,
    questionCount: 5,
    totalAttempts: 0,
    isStarter: true,
    questions: [
      {
        id: 'bio_1',
        prompt: 'During the Bohr effect, how does an increase in blood CO2 and a drop in pH affect hemoglobin’s affinity for oxygen?',
        options: [
          'Increases affinity, shifting the curve left',
          'Decreases affinity, shifting the curve right to release O2 to tissues',
          'Eliminates cooperative binding entirely',
          'Prevents oxygen from binding in the alveoli',
        ],
        correctIndex: 1,
        explanation:
          'Higher H+ and CO2 stabilize the T (tense) state of hemoglobin, promoting oxygen unloading in metabolically active tissues.',
      },
      {
        id: 'bio_2',
        prompt: 'Where does the citric acid (Krebs) cycle take place in eukaryotic cells?',
        options: [
          'Cytosol',
          'Mitochondrial matrix',
          'Inner mitochondrial intermembrane space',
          'Rough endoplasmic reticulum',
        ],
        correctIndex: 1,
        explanation:
          'Pyruvate enters the mitochondrial matrix, where acetyl-CoA is oxidized through the citric acid cycle.',
      },
      {
        id: 'bio_3',
        prompt: 'Which plant vascular tissue transports dissolved sugars bidirectionally from sources to sinks?',
        options: ['Xylem', 'Phloem', 'Epidermis', 'Cortex'],
        correctIndex: 1,
        explanation:
          'Phloem sieve-tube elements transport sucrose and nutrients via pressure-flow from photosynthetic sources to growing sinks.',
      },
      {
        id: 'bio_4',
        prompt: 'The sodium-potassium pump (Na+/K+-ATPase) moves ions across the plasma membrane in which ratio per ATP hydrolyzed?',
        options: [
          '2 Na+ out, 3 K+ in',
          '3 Na+ out, 2 K+ in',
          '3 Na+ in, 2 K+ out',
          '1 Na+ out, 1 K+ in',
        ],
        correctIndex: 1,
        explanation:
          'Each ATP hydrolysis exports 3 Na+ ions and imports 2 K+ ions against their electrochemical gradients.',
      },
      {
        id: 'bio_5',
        prompt: 'Which molecule acts as the final electron acceptor at the end of the aerobic electron transport chain?',
        options: ['NAD+', 'FAD', 'Oxygen (O2)', 'Carbon dioxide (CO2)'],
        correctIndex: 2,
        explanation:
          'Molecular oxygen accepts electrons and combines with protons to form water at Complex IV.',
      },
    ],
  },
  {
    id: 'starter_quant_reasoning',
    creatorId: 'prepdeck_starter',
    creatorName: 'Mohiraj Das',
    title: 'Quantitative Aptitude & Probability',
    description:
      'Sharp timed drills on combinatorics, conditional probability, and ratio scaling for competitive exams.',
    subject: 'Mathematics',
    difficulty: 'Advanced',
    visibility: 'public',
    timeLimitMinutes: 10,
    questionCount: 4,
    totalAttempts: 0,
    isStarter: true,
    questions: [
      {
        id: 'math_1',
        prompt: 'Two fair six-sided dice are rolled. What is the probability that their sum is 7 given that the first die shows an odd number?',
        options: ['1/6', '1/3', '1/12', '5/36'],
        correctIndex: 0,
        explanation:
          'Regardless of whether the first die is 1, 3, or 5, there is exactly 1 out of 6 outcomes on the second die that yields a sum of 7.',
      },
      {
        id: 'math_2',
        prompt: 'If a study group of 4 students is chosen from 6 seniors and 4 juniors, how many committees contain at least 3 seniors?',
        options: ['80', '95', '110', '60'],
        correctIndex: 1,
        explanation:
          'C(6,3)*C(4,1) + C(6,4)*C(4,0) = 20*4 + 15*1 = 80 + 15 = 95.',
      },
      {
        id: 'math_3',
        prompt: 'A price increases by 25% and then decreases by 20%. What is the net percentage change from the original price?',
        options: ['+5%', '0% (No change)', '-5%', '+2.5%'],
        correctIndex: 1,
        explanation:
          '1.25 × 0.80 = 1.00, so the final price equals 100% of the original value.',
      },
      {
        id: 'math_4',
        prompt: 'What is the sum of all interior angles of a regular octagon?',
        options: ['720°', '900°', '1080°', '1260°'],
        correctIndex: 2,
        explanation:
          'Sum of interior angles = (n - 2) × 180° = (8 - 2) × 180° = 1080°.',
      },
    ],
  },
];

export const SAMPLE_UPLOAD_JSON = `{
  "title": "Modern Web & TypeScript Essentials",
  "description": "Practice questions covering TypeScript narrowing, React hooks, and browser performance.",
  "subject": "Web Engineering",
  "difficulty": "Intermediate",
  "timeLimitMinutes": 8,
  "questions": [
    {
      "prompt": "Which TypeScript utility type constructs a type with all properties of T set to optional?",
      "options": ["Required<T>", "Partial<T>", "Readonly<T>", "Pick<T, K>"],
      "correctIndex": 1,
      "explanation": "Partial<T> maps every property of T to be optional (?)."
    },
    {
      "prompt": "Which CSS properties can the browser compositor animate without triggering layout recalculation?",
      "options": [
        "width and height",
        "top and left",
        "transform and opacity",
        "margin and padding"
      ],
      "correctIndex": 2,
      "explanation": "transform and opacity are GPU-composited properties that avoid layout and paint thrashing."
    },
    {
      "prompt": "In React, what is the primary purpose of the key prop when rendering lists?",
      "options": [
        "To style odd and even rows",
        "To help React identify which items changed, were added, or removed",
        "To automatically sort array items",
        "To pass props to child portals"
      ],
      "correctIndex": 1,
      "explanation": "Stable keys let React's reconciliation diff list items accurately across renders."
    }
  ]
}`;
