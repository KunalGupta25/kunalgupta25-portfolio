"""Reduce em-dash cadence in rendered card/copy (impeccable: em-dash-overuse).

Rewrites em-dashes to punctuation in card descriptions, excerpts, chip notes and
view intros on the flagged pages (projects, blog, ai-lab). Long article bodies
are left alone (the rule exempts them).
"""
from pathlib import Path

ROOT = Path('/home/z/my-project/src')

REPLACEMENTS = {
    'content/site.ts': [
        (
            "'A clean, professional website for a coconut and agro export business — SEO-ready and built to turn visitors into lead enquiries.',",
            "'A clean, professional website for a coconut and agro export business, SEO-ready and built to turn visitors into lead enquiries.',",
        ),
        (
            "'An AI study platform built on RAG and MCP for grounded, personalized learning — conversational knowledge spaces with a built-in AI tutor.',",
            "'An AI study platform built on RAG and MCP for grounded, personalized learning, with conversational knowledge spaces and a built-in AI tutor.',",
        ),
        (
            "'A space for exploring, testing and prototyping AI ideas, tools and capabilities — from quick prompts to full agentic workflows.',",
            "'A space for exploring, testing and prototyping AI ideas, tools and capabilities, from quick prompts to full agentic workflows.',",
        ),
        (
            "'Tell me what you are building — I will help you ship it, fast and well.',",
            "'Tell me what you are building. I will help you ship it, fast and well.',",
        ),
    ],
    'content/projects.ts': [
        (
            "'An automation that reads incoming invoices, extracts the line items, validates totals and files everything — no more manual entry.',",
            "'An automation that reads incoming invoices, extracts the line items, validates totals and files everything, with no more manual entry.',",
        ),
        (
            "'One long-form piece becomes a week of platform-native content — posts, threads, and newsletters generated, reviewed and scheduled automatically.',",
            "'One long-form piece becomes a week of platform-native content: posts, threads and newsletters generated, reviewed and scheduled automatically.',",
        ),
        (
            "'A personal AI agent connected to my notes, reading lists and projects through MCP — ask anything, get answers grounded in my own knowledge base.',",
            "'A personal AI agent connected to my notes, reading lists and projects through MCP: ask anything and get answers grounded in my own knowledge base.',",
        ),
        (
            "'A lightweight content engine behind this portfolio — projects, posts and pages managed as structured data with an editorial workflow.',",
            "'A lightweight content engine behind this portfolio: projects, posts and pages managed as structured data with an editorial workflow.',",
        ),
        (
            "'An agent that researches a topic end to end — searching sources, extracting findings with citations, and producing a structured brief.',",
            "'An agent that researches a topic end to end, searching sources, extracting findings with citations, and producing a structured brief.',",
        ),
        (
            "'A service-business portal for appointments and payments — real-time booking, automated invoices, and a clean admin view of the whole pipeline.',",
            "'A service-business portal for appointments and payments: real-time booking, automated invoices and a clean admin view of the whole pipeline.',",
        ),
        (
            "'A branded space where my clients track projects, approve deliverables, settle invoices and reach me directly — replacing scattered email threads.',",
            "'A branded space where my clients track projects, approve deliverables, settle invoices and reach me directly, replacing scattered email threads.',",
        ),
    ],
    'content/blog.ts': [
        (
            "'How I connected lead capture, AI parsing, proposal generation and follow-up tracking into one automation — and gave myself about five hours back every week.',",
            "'How I connected lead capture, AI parsing, proposal generation and follow-up tracking into one automation and gave myself about five hours back every week.',",
        ),
        (
            "'The exact process I use to take an AI project idea to a working prototype in under two weeks — scoping, model selection, and cutting scope without cutting value.',",
            "'The exact process I use to take an AI project idea to a working prototype in under two weeks: scoping, model selection, and cutting scope without cutting value.',",
        ),
        (
            "'A retrospective of the side projects that taught me the most — including the ones that flopped — and the rules I now follow before starting any new one.',",
            "'A retrospective of the side projects that taught me the most, including the ones that flopped, and the rules I now follow before starting any new one.',",
        ),
        (
            "'Beyond the hype: four automation patterns I have seen deliver real, measurable hours back — lead qualification, invoice processing, content repurposing and reporting.',",
            "'Beyond the hype: four automation patterns I have seen deliver real, measurable hours back: lead qualification, invoice processing, content repurposing and reporting.',",
        ),
        (
            "'The plan I am following from second year through graduation — foundations, projects, AI specialization, and how I am turning coursework into shipped work.',",
            "'The plan I am following from second year through graduation: foundations, projects, AI specialization, and how I am turning coursework into shipped work.',",
        ),
    ],
    'components/views/AILabView.tsx': [
        (
            "'Prompt engineering, fine-tuning studies, structured extraction — tested on real tasks, measured against real baselines.',",
            "'Prompt engineering, fine-tuning studies and structured extraction, tested on real tasks and measured against real baselines.',",
        ),
        (
            "'Typed tool servers built on the Model Context Protocol: search, fetch, summarize — the plumbing behind grounded agents.',",
            "'Typed tool servers built on the Model Context Protocol: search, fetch and summarize, the plumbing behind grounded agents.',",
        ),
        (
            "'Small but complete demos of each experiment — no screenshots of vaporware. If it is listed here, it runs.',",
            "'Small but complete demos of each experiment, no screenshots of vaporware. If it is listed here, it runs.',",
        ),
        (
            "'Longer investigations: retrieval quality, agentic patterns, evaluation methods — documented from hypothesis to result.',",
            "'Longer investigations: retrieval quality, agentic patterns and evaluation methods, documented from hypothesis to result.',",
        ),
        (
            "'An agent that researches a topic end to end — searching sources, extracting findings with per-claim citations, and assembling a structured brief.',",
            "'An agent that researches a topic end to end, searching sources, extracting findings with per-claim citations, and assembling a structured brief.',",
        ),
        (
            "'A personal AI agent connected to my notes, highlights and project docs through MCP — grounded answers from my own knowledge base.',",
            "'A personal AI agent connected to my notes, highlights and project docs through MCP, with grounded answers from my own knowledge base.',",
        ),
        (
            "'An editor-integrated assistant experiment exploring tool use and agentic coding patterns — read the write-up on the blog.',",
            "'An editor-integrated assistant experiment exploring tool use and agentic coding patterns; read the write-up on the blog.',",
        ),
        (
            'A working lab where AI ideas get tested in the open — every experiment documented,',
            'A working lab where AI ideas get tested in the open: every experiment documented,',
        ),
        (
            '— {chip.note}',
            '{chip.note}',
        ),
    ],
    'components/views/BlogView.tsx': [
        (
            'Notes from building AI products, automations and side projects — including what',
            'Notes from building AI products, automations and side projects, including what',
        ),
    ],
}

for rel, pairs in REPLACEMENTS.items():
    f = ROOT / rel
    src = f.read_text()
    for old, new in pairs:
        if old not in src:
            print(f'MISSING in {rel}: {old[:70]}...')
        else:
            src = src.replace(old, new)
    f.write_text(src)
print('done')
