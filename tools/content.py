"""All of the site's content lives here.

Edit this file, then run `python3 tools/build.py` from the repository root to
regenerate index.html and cv.html. Abstracts are read from tools/abstracts.json,
keyed by arXiv id.
"""

ME = "Shyam Marjit"

PROFILE = {
    "name": "Shyam Marjit",
    "roles": [
        'M.Tech (Research) Student, <a href="https://iisc.ac.in/">Indian Institute of Science</a>',
        'Visual Computing Lab, advised by <a href="https://anirbanchakraborty.github.io/">Dr. Anirban Chakraborty</a>',
    ],
    "bio": [
        "I work on computer vision and vision&ndash;language models. I am interested in how multimodal models "
        "perceive, generate and reason, and in how to evaluate and adapt them for new tasks without losing the "
        "generalization they learned in pre-training.",
        'I am an M.Tech (Research) student in <a href="https://cds.iisc.ac.in/">Computational and Data Science</a> '
        'at IISc Bangalore, where my thesis looks at judging text-to-image generations with vision&ndash;language '
        'models and at composed image retrieval. Before that, I did my B.Tech in Computer Science at '
        '<a href="https://www.iiitg.ac.in/">IIIT Guwahati</a> and spent my final semester at '
        '<a href="https://cvit.iiit.ac.in/">CVIT, IIIT Hyderabad</a> with '
        '<a href="https://faculty.iiit.ac.in/~jawahar/">Prof. C.V. Jawahar</a>.',
    ],
    "email_user": "shyammarjit",
    "email_domain": "iisc.ac.in",
    "photo": "https://github.com/shyammarjit.png?size=600",
    "links": [
        ("CV", "cv.html"),
        ("Google Scholar", "https://scholar.google.com/citations?user=tg4LJ94AAAAJ&hl=en"),
        ("GitHub", "https://github.com/shyammarjit"),
        ("LinkedIn", "https://www.linkedin.com/in/shyam-marjit/"),
        ("Twitter", "https://x.com/ShyamMarjit2"),
    ],
}

INTERESTS = [
    ("Multimodal perception",
     "Vision&ndash;language foundations for segmentation, detection and localization, including sketch and open-vocabulary queries."),
    ("Generative models for images &amp; video",
     "Personalizing, editing and controlling diffusion models, and measuring what they actually get right."),
    ("Evaluation, explanations &amp; fairness",
     "Holistic benchmarks for generative models, explanations of what they produce, and the biases they carry."),
    ("Adapting VLMs to new tasks",
     "Using vision&ndash;language models for new downstream applications, including at test time, while keeping the generalization they learned in pre-training."),
]

# (date, html). Most recent first. The first NEWS_VISIBLE items are shown; the rest sit behind "Show more".
NEWS_VISIBLE = 6
NEWS = [
    ("Oct 2026", 'Preprint <a href="#archsampling">Architectural Sampling</a> on test-time scaling for VLMs is out on arXiv.'),
    ("2026", '<a href="#dyneval">DynEval</a>, my first-author work on evaluating text-to-image models, accepted at <strong>ECCV 2026</strong>.'),
    ("2026", '<a href="#videomsn">Image Classifiers are Efficient Self-Supervised Video Representation Learners</a> accepted at <strong>BMVC 2026</strong>.'),
    ("2026", '<a href="#ttrv">TTRV</a>, test-time reinforcement learning for VLMs, accepted at <strong>CVPR 2026</strong>.'),
    ("2025", '<a href="#o3slm">O3SLM</a> accepted at <strong>AAAI 2026</strong> and <a href="#fedscal">FedSCAl</a> accepted at <strong>WACV 2026</strong>.'),
    ("Aug 2025", 'Started my M.Tech (Research) in Computational and Data Science at <strong>IISc Bangalore</strong>.'),
    ("2025", '<a href="#lr0fm">LR0.FM</a> accepted at <strong>ICLR 2025</strong> and <a href="#clipdrawpp">CLIPDraw++</a> at the <strong>CVPR 2025</strong> CVEU workshop.'),
    ("2024", '<a href="#diffusekrona">DiffuseKronA</a> accepted at <strong>WACV 2025</strong>.'),
    ("2023", '<a href="#limiteddata">Limited Data, Unlimited Potential</a> accepted at <strong>WACV 2024</strong>.'),
    ("2023", 'Graduated with a B.Tech in Computer Science and Engineering from IIIT Guwahati.'),
    ("2022", 'Selected for the Focus Area Science Technology Summer Fellowship (FASTSF) for the second time.'),
    ("2021", 'Selected for the Focus Area Science Technology Summer Fellowship (FASTSF), Indian Academy of Sciences.'),
]

# Publications, newest first. Only papers that are publicly available (published or on arXiv).
#   selected: shown under the "Selected" tab
#   eq: authors with equal contribution (marked with *)
#   links: (label, url) in display order
#   bib: BibTeX fields
PUBS = [
    {
        "id": "archsampling", "selected": False, "year": 2026,
        "title": "Architectural Sampling: Test-Time Scaling via Computational Diversity in Frozen Vision-Language Models",
        "authors": ["Akshit Singh", "Shyam Marjit", "Wei Lin", "Leonid Karlinsky", "M. Jehanzeb Mirza"],
        "venue": "arXiv preprint, 2026", "short": "arXiv",
        "img": "archsampling.webp", "arxiv": "2610.01687",
        "links": [("webpage", "https://akshit21112002.github.io/Architectural-Sampling/"),
                  ("arXiv", "https://arxiv.org/abs/2610.01687"),
                  ("code", "https://github.com/Akshit21112002/Architectural-Sampling")],
        "bib": {"type": "article", "key": "singh2026architectural", "journal": "arXiv preprint arXiv:2610.01687"},
    },
    {
        "id": "videomsn", "selected": False, "year": 2026,
        "title": "Image Classifiers are Efficient Self-Supervised Video Representation Learners",
        "authors": ["Owais Iqbal", "Sudipta Sarkar", "Shyam Marjit", "Omprakash Chakraborty", "Anirban Chakraborty", "Abir Das"],
        "venue": "BMVC 2026", "short": "BMVC",
        "img": "videomsn.webp", "arxiv": "2609.40347",
        "links": [("webpage", "https://cvir.github.io/projects/videomsn"),
                  ("arXiv", "https://arxiv.org/abs/2609.40347"),
                  ("code", "https://github.com/CVIR/VideoMSN")],
        "bib": {"type": "inproceedings", "key": "iqbal2026image", "booktitle": "British Machine Vision Conference (BMVC)"},
    },
    {
        "id": "dyneval", "selected": True, "year": 2026, "tags": ["First author"],
        "title": "DynEval: Holistic Evaluations of T2I Generative Models in the Wild",
        "authors": ["Shyam Marjit", "Dheeraj Baiju", "Anuj Shikarkhane", "Akhil Sakthieswaran", "Sayak Paul", "Anirban Chakraborty"],
        "venue": "ECCV 2026", "short": "ECCV",
        "img": "dyneval.webp", "arxiv": "2607.11199",
        "links": [("webpage", "https://vcl-iisc.github.io/dyneval/"),
                  ("arXiv", "https://arxiv.org/abs/2607.11199"),
                  ("code", "https://github.com/vcl-iisc/dyneval_code"),
                  ("dataset", "https://huggingface.co/datasets/vcl-iisc/DynEval-dataset"),
                  ("model", "https://huggingface.co/vcl-iisc/DynEval-Evaluator")],
        "bib": {"type": "inproceedings", "key": "marjit2026dyneval", "booktitle": "European Conference on Computer Vision (ECCV)"},
    },
    {
        "id": "ttrv", "selected": True, "year": 2026,
        "title": "TTRV: Test-Time Reinforcement Learning for Vision Language Models",
        "authors": ["Akshit Singh", "Shyam Marjit", "Wei Lin", "Paul Gavrikov", "Serena Yeung-Levy", "Hilde Kuehne",
                    "Rogerio Feris", "Sivan Doveh", "James Glass", "M. Jehanzeb Mirza"],
        "venue": "CVPR 2026", "short": "CVPR",
        "img": "ttrv.webp", "arxiv": "2510.06783",
        "links": [("webpage", "https://akshit21112002.github.io/ttrvproject/"),
                  ("arXiv", "https://arxiv.org/abs/2510.06783"),
                  ("paper", "https://openaccess.thecvf.com/content/CVPR2026/html/Singh_TTRV_Test-Time_Reinforcement_Learning_for_Vision_Language_Models_CVPR_2026_paper.html"),
                  ("code", "https://github.com/Akshit21112002/TTRV")],
        "bib": {"type": "inproceedings", "key": "singh2026ttrv",
                "booktitle": "Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)",
                "pages": "33153--33163"},
    },
    {
        "id": "o3slm", "selected": True, "year": 2026, "tags": ["Equal contribution"],
        "title": "O3SLM: Open Weight, Open Data, and Open Vocabulary Sketch-Language Model",
        "authors": ["Rishi Gupta", "Mukilan Karuppasamy", "Shyam Marjit", "Aditay Tripathi", "Anirban Chakraborty"],
        "eq": ["Mukilan Karuppasamy", "Shyam Marjit"],
        "venue": "AAAI 2026", "short": "AAAI",
        "img": "o3slm.webp", "arxiv": "2511.14368",
        "links": [("webpage", "https://vcl-iisc.github.io/O3SLM/"),
                  ("arXiv", "https://arxiv.org/abs/2511.14368"),
                  ("paper", "https://doi.org/10.1609/aaai.v40i6.42450"),
                  ("code", "https://github.com/vcl-iisc/O3SLM_code"),
                  ("dataset", "https://huggingface.co/datasets/anirban-iisc/SketchVCL")],
        "bib": {"type": "inproceedings", "key": "gupta2026o3slm",
                "booktitle": "Proceedings of the AAAI Conference on Artificial Intelligence",
                "pages": "4511--4519", "doi": "10.1609/aaai.v40i6.42450"},
    },
    {
        "id": "fedscal", "selected": True, "year": 2026, "tags": ["Equal contribution"],
        "title": "FedSCAl: Leveraging Server and Client Alignment for Unsupervised Federated Source-Free Domain Adaptation",
        "authors": ["M Yashwanth", "Sampath Koti", "Arunabh Singh", "Shyam Marjit", "Anirban Chakraborty"],
        "eq": ["M Yashwanth", "Sampath Koti", "Arunabh Singh", "Shyam Marjit"],
        "venue": "WACV 2026", "short": "WACV",
        "img": "fedscal.webp", "arxiv": "2512.06738",
        "links": [("webpage", "https://vcl-iisc.github.io/FedSCAl/"),
                  ("arXiv", "https://arxiv.org/abs/2512.06738"),
                  ("paper", "https://doi.org/10.1109/WACV61042.2026.00400"),
                  ("code", "https://github.com/vcl-iisc/SCAl")],
        "bib": {"type": "inproceedings", "key": "yashwanth2026fedscal",
                "booktitle": "Proceedings of the IEEE/CVF Winter Conference on Applications of Computer Vision (WACV)",
                "pages": "4108--4117", "doi": "10.1109/WACV61042.2026.00400"},
    },
    {
        "id": "clipdrawpp", "selected": True, "year": 2025, "tags": ["Equal contribution"],
        "title": "CLIPDraw++: Text-to-Sketch Synthesis with Simple Primitives",
        "authors": ["Nityanand Mathur", "Shyam Marjit", "Abhra Chaudhuri", "Anjan Dutta"],
        "eq": ["Nityanand Mathur", "Shyam Marjit"],
        "venue": "CVPR 2025 Workshops (CVEU)", "short": "CVPRW",
        "img": "clipdrawpp.webp", "arxiv": "2312.02345",
        "links": [("webpage", "https://clipdrawx.github.io/"),
                  ("arXiv", "https://arxiv.org/abs/2312.02345"),
                  ("paper", "https://openaccess.thecvf.com/content/CVPR2025W/CVEU/html/Mathur_CLIPDraw_Text-to-Sketch_Synthesis_with_Simple_Primitives_CVPRW_2025_paper.html")],
        "bib": {"type": "inproceedings", "key": "mathur2025clipdraw",
                "booktitle": "Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)",
                "pages": "6247--6256"},
    },
    {
        "id": "lr0fm", "selected": True, "year": 2025,
        "title": "LR0.FM: Low-Resolution Zero-Shot Classification Benchmark for Foundation Models",
        "authors": ["Priyank Pathak", "Shyam Marjit", "Shruti Vyas", "Yogesh S Rawat"],
        "venue": "ICLR 2025", "short": "ICLR",
        "img": "lr0fm.webp", "arxiv": "2502.03950",
        "links": [("webpage", "https://ucf-crcv.github.io/lr0.fm"),
                  ("arXiv", "https://arxiv.org/abs/2502.03950"),
                  ("OpenReview", "https://openreview.net/forum?id=AsFxRSLtqR"),
                  ("code", "https://github.com/shyammarjit/LR0.FM")],
        "bib": {"type": "inproceedings", "key": "pathak2025lr0fm",
                "booktitle": "International Conference on Learning Representations (ICLR)"},
    },
    {
        "id": "diffusekrona", "selected": True, "year": 2025, "tags": ["First author"],
        "title": "DiffuseKronA: A Parameter Efficient Fine-tuning Method for Personalized Diffusion Models",
        "authors": ["Shyam Marjit", "Harshit Singh", "Nityanand Mathur", "Sayak Paul", "Chia-Mu Yu", "Pin-Yu Chen"],
        "venue": "WACV 2025", "short": "WACV",
        "img": "diffusekrona.webp", "arxiv": "2402.17412",
        "links": [("webpage", "https://diffusekrona.github.io/"),
                  ("arXiv", "https://arxiv.org/abs/2402.17412"),
                  ("paper", "https://openaccess.thecvf.com/content/WACV2025/papers/Marjit_DiffuseKronA_A_Parameter_Efficient_Fine-Tuning_Method_for_Personalized_Diffusion_Models_WACV_2025_paper.pdf"),
                  ("code", "https://github.com/IBM/DiffuseKronA")],
        "bib": {"type": "inproceedings", "key": "marjit2025diffusekrona",
                "booktitle": "Proceedings of the IEEE/CVF Winter Conference on Applications of Computer Vision (WACV)",
                "pages": "3529--3538", "doi": "10.1109/WACV61041.2025.00348"},
    },
    {
        "id": "limiteddata", "selected": False, "year": 2024,
        "title": "Limited Data, Unlimited Potential: A Study on ViTs Augmented by Masked Autoencoders",
        "authors": ["Srijan Das", "Tanmay Jain", "Dominick Reilly", "Pranav Balaji", "Soumyajit Karmakar", "Shyam Marjit",
                    "Xiang Li", "Abhijit Das", "Michael S. Ryoo"],
        "venue": "WACV 2024", "short": "WACV",
        "img": "limiteddata.webp", "arxiv": "2310.20704",
        "links": [("arXiv", "https://arxiv.org/abs/2310.20704"),
                  ("paper", "https://doi.org/10.1109/WACV57701.2024.00673"),
                  ("code", "https://github.com/dominickrei/Limited-data-vits")],
        "bib": {"type": "inproceedings", "key": "das2024limited",
                "booktitle": "Proceedings of the IEEE/CVF Winter Conference on Applications of Computer Vision (WACV)",
                "pages": "6864--6874", "doi": "10.1109/WACV57701.2024.00673"},
    },
    {
        "id": "eeg-channel", "selected": False, "year": 2025,
        "title": "A Hybrid Sequential Forward Channel Selection Method for Enhancing EEG-Based Emotion Recognition",
        "authors": ["Shyam Marjit", "Parag Jyoti Das", "Upasana Talukdar", "Shyamanta M. Hazarika"],
        "venue": "Journal of Experimental &amp; Theoretical Artificial Intelligence, 2025", "short": "JETAI",
        "links": [("paper", "https://doi.org/10.1080/0952813X.2023.2301367")],
        "bib": {"type": "article", "key": "marjit2025hybrid",
                "journal": "Journal of Experimental \\& Theoretical Artificial Intelligence",
                "volume": "37", "number": "6", "pages": "871--895", "doi": "10.1080/0952813X.2023.2301367"},
    },
    {
        "id": "gene-selection", "selected": False, "year": 2023,
        "title": "Simulated Annealing Aided Genetic Algorithm for Gene Selection from Microarray Data",
        "authors": ["Shyam Marjit", "Trinav Bhattacharyya", "Bitanu Chatterjee", "Ram Sarkar"],
        "venue": "Computers in Biology and Medicine, 2023", "short": "CBM",
        "links": [("paper", "https://doi.org/10.1016/j.compbiomed.2023.106854")],
        "bib": {"type": "article", "key": "marjit2023simulated", "journal": "Computers in Biology and Medicine",
                "volume": "158", "pages": "106854", "doi": "10.1016/j.compbiomed.2023.106854"},
    },
    {
        "id": "eeg-features", "selected": False, "year": 2021,
        "title": "Enhancing EEG-Based Emotion Recognition Using MultiDomain Features and Genetic Algorithm Based Feature Selection",
        "authors": ["Shyam Marjit", "Upasana Talukdar", "Shyamanta M. Hazarika"],
        "venue": "PReMI 2021", "short": "PReMI",
        "links": [("paper", "https://doi.org/10.1007/978-3-031-12700-7_36")],
        "bib": {"type": "inproceedings", "key": "marjit2021enhancing",
                "booktitle": "Pattern Recognition and Machine Intelligence (PReMI)",
                "pages": "345--353", "doi": "10.1007/978-3-031-12700-7_36"},
    },
]

# Education and research experience (newest first)
JOURNEY = [
    {
        "when": "Aug 2025 &ndash; now",
        "where": "Indian Institute of Science (IISc), Bangalore",
        "role": "M.Tech (Research) in Computational and Data Science &middot; Visual Computing Lab",
        "cv_extra": "CPI 9.3/10",
        "points": [
            'Master&rsquo;s thesis and Project Associate-I in the Visual Computing Lab, advised by '
            '<a href="https://anirbanchakraborty.github.io/">Dr. Anirban Chakraborty</a>.',
            "Evaluating text-to-image generations with a VLM-as-a-judge approach.",
            "Building a state-of-the-art composed image retrieval model.",
        ],
    },
    {
        "when": "2023",
        "where": "Center for Visual Information Technology (CVIT), IIIT Hyderabad",
        "role": "Bachelor&rsquo;s thesis &amp; Research Fellow (8th semester)",
        "points": [
            'Advised by <a href="https://faculty.iiit.ac.in/~jawahar/">Prof. C.V. Jawahar</a>, as a member of the '
            "Mobility team, which uses AI to improve road safety and autonomous driving.",
            "Diffusion models for downstream tasks such as semantic segmentation in urban road scenes.",
            "Fixing segmentation masks through language interaction instead of the usual click-based approach.",
        ],
    },
    {
        "when": "2019 &ndash; 2023",
        "where": "Indian Institute of Information Technology (IIIT) Guwahati",
        "role": "B.Tech in Computer Science and Engineering",
        "cv_extra": "CPI 8.51/10",
        "points": [],
    },
]

HONORS = [
    ("Focus Area Science Technology Summer Fellowship (FASTSF), Indian Academy of Sciences",
     "Selected twice, in 2021 and 2022, from over 28,000 engineering students"),
]

SERVICE = [
    ("Reviewer", "CVPR, ECCV, AAAI, WACV"),
    ("Teaching Assistant", "Numerical Linear Algebra (DS 284), CDS, IISc"),
    ("Mentor, IIITG Robotics Club", "Dec 2020 &ndash; Feb 2021"),
    ("Student mentor, IIIT Guwahati", "Undergraduate students, 2021 and 2023"),
]

SKILLS = [
    ("Languages", "Python, C, Lua, LaTeX, MATLAB"),
    ("Frameworks", "PyTorch, TensorFlow, Keras, NumPy, SciPy, Pandas, OpenCV"),
    ("Robotics &amp; simulation", "ROS, CoppeliaSim, Gazebo"),
]

COURSES = [
    ("Computer science", "Artificial Intelligence, Machine Learning, Deep Learning, Computer Vision, Natural Language "
                         "Processing, Programming Languages &amp; Data Structures, Analysis &amp; Design of Algorithms"),
    ("Mathematics", "Linear Algebra, Multivariable Calculus, Probability &amp; Statistics, Optimization, Real Analysis, "
                    "Differential Equations"),
]
