import { Card, CardContent, CardHeader, CardTitle } from '@pixelore/react'
import { glottologCitations } from '../data/citations.ts'

export function SourcesPanel() {
  const citations = glottologCitations()
  return (
    <aside className="panel" aria-label="Sources">
      <Card>
        <CardHeader>
          <CardTitle className="panel-title">Sources</CardTitle>
        </CardHeader>
        <CardContent className="panel-copy">
          <p>Each Glottolog 5.4 code used on the map is listed once. The link names the language.</p>
          <ul className="source-list">
            {citations.map((citation) => (
              <li key={citation.code}>
                <a className="source-link" href={citation.url} target="_blank" rel="noreferrer">
                  {citation.name} · Glottolog 5.4
                </a>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </aside>
  )
}
