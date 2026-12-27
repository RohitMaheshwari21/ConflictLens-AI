import { sql } from "drizzle-orm";
import { model, vectorize } from "../retrieval";
import { access, type Tx } from "./store";
import { encode, version } from "./embedding";

export async function retrieve(t: Tx, u: string, w: string, q: string) {
  await access(t, u, w);
  const vector = vectorize(q),
    neural = (await encode([q]))?.[0];
  const ranked = await t.execute(sql`with ranked as (
 select version as id,ordinal as paragraph,body as line,
 ts_rank_cd(to_tsvector('simple',body),plainto_tsquery('simple',${q})) as lexical,
 case when model=${model} and embedding is not null then 1-(embedding <=> ${vector ? JSON.stringify(vector) : null}::vector) else 0 end as concept,
 case when semantic_model=${version} and semantic_embedding is not null then 1-(semantic_embedding <=> ${neural ? JSON.stringify(neural) : null}::vector) else 0 end as semantic
 from chunks where workspace=${w})
 select id,paragraph,line,lexical+coalesce(concept,0)+coalesce(semantic,0) as score,semantic from ranked
 where lexical>0 or concept>=0.38 or semantic>=0.44 order by score desc,id,paragraph limit 10`);
  return ranked.rows;
}
