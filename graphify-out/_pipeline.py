import json
from pathlib import Path
from graphify.build import build_from_json
from graphify.cluster import cluster, cohesion_score
from graphify.analyze import god_nodes, surprising_connections, suggest_questions
from graphify.report import generate
from graphify.export import to_json, to_html

out = Path('meepo-bot/graphify-out')
data = json.loads(out.joinpath('.graphify_merged.json').read_text())
G = build_from_json(data)
print(f'Graph: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges')

communities = cluster(G)
print(f'Communities: {len(communities)}')

for cid, nodes in communities.items():
    for n in nodes:
        if n in G:
            G.nodes[n]['community'] = cid

community_labels = {}
for cid, nodes in communities.items():
    best = max(nodes, key=lambda n: G.degree(n))
    community_labels[cid] = G.nodes[best].get('label', best)

cohesion_scores = {cid: cohesion_score(G, nodes) for cid, nodes in communities.items()}
print('Cohesion:', {community_labels[k]: round(v, 3) for k, v in cohesion_scores.items()})

gn = god_nodes(G)
print('God nodes:', [(g['label'], g['edges']) for g in gn[:5]])

sc = surprising_connections(G, communities)
print(f'Surprising: {len(sc)}')

sq = suggest_questions(G, communities, community_labels)
print(f'Questions: {len(sq)}')

detection = {'total_files': 961, 'total_words': 2290922, 'files': {'code': 622, 'document': 330, 'paper': 0, 'image': 9}, 'skipped_sensitive': 10}
report = generate(G, communities, cohesion_scores, community_labels, gn, sc, detection, {'input': 0, 'output': 0}, 'meepo-bot/', sq)
out.joinpath('GRAPH_REPORT.md').write_text(report)
print(f'Report: {len(report)} bytes')

to_json(G, communities, str(out / 'graph.json'))
to_html(G, communities, str(out / 'graph.html'), community_labels)
print('Exported graph.json + graph.html')
print('DONE')
