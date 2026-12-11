using System.Net.Http.Json;
using System.Text;
using System.Text.Json.Nodes;
using static FixtureSupport;

// HTTP integration tests: routing, JSON parsing, dependency injection, the real rule library and the
// SQLite store, through a real local Kestrel process. Run with run.py (it supplies BASE_URL).

var client = CreateClient();

// --- Supplied accepted flow ---------------------------------------------------------------------
var created = await client.PostAsJsonAsync("/api/sessions", new { boardId = "reference" });
Check((int)created.StatusCode == 201, "create returns 201");
var session = await ReadJsonAsync(created);
var id = session["sessionId"]!.GetValue<string>();
Check(JsonNode.DeepEquals(session["state"], FixtureState("F01")), "created state equals F01");

var east = await MoveAsync(client, id, "east");
Check((int)east.StatusCode == 200, "legal East returns 200");
var confirmed = await ReadJsonAsync(east);
Check(confirmed["state"]!["position"]!["x"]!.GetValue<int>() == 1, "East moves to x=1");
Check(confirmed["state"]!["movesRemaining"]!.GetValue<int>() == 5, "East leaves five moves");
Check(JsonNode.DeepEquals(confirmed, await GetSessionAsync(client, id)), "subsequent GET equals the confirmed envelope");

// --- Rejected flow ------------------------------------------------------------------------------
// >>> W5.06 owned: domain rejection and malformed JSON assertions
// South after East hits the centre wall: 409 ILLEGAL_ACTION and nothing stored changes.
var south = await MoveAsync(client, id, "south");
Check((int)south.StatusCode == 409, "South into the wall returns 409");
CheckError(await ReadJsonAsync(south), "ILLEGAL_ACTION", "South into the wall");
Check(JsonNode.DeepEquals(confirmed, await GetSessionAsync(client, id)), "GET after the wall equals the confirmed envelope");

// Raw "{" cannot be produced by serialising an object, so StringContent is used.
var malformed = await client.PostAsync($"/api/sessions/{id}/actions",
    new StringContent("{", Encoding.UTF8, "application/json"));
Check((int)malformed.StatusCode == 400, "malformed JSON returns 400");
CheckError(await ReadJsonAsync(malformed), "INVALID_REQUEST", "malformed JSON");
Check(JsonNode.DeepEquals(confirmed, await GetSessionAsync(client, id)), "GET after malformed JSON equals the confirmed envelope");

// Independently chosen case: a well-formed body with an unknown direction is input, not a rule: 400.
var unknown = await MoveAsync(client, id, "up");
Check((int)unknown.StatusCode == 400, "unknown direction 'up' returns 400");
CheckError(await ReadJsonAsync(unknown), "INVALID_REQUEST", "unknown direction");
Check(JsonNode.DeepEquals(confirmed, await GetSessionAsync(client, id)), "GET after the unknown direction is unchanged");
// <<< W5.06 owned

// --- Supplied atomic save check (only when the host runs with TRAINING_FAILURES=1) ---------------
if (Environment.GetEnvironmentVariable("TRAINING_FAILURES") == "1")
{
    var request = new HttpRequestMessage(HttpMethod.Post, $"/api/sessions/{id}/actions")
    {
        Content = JsonContent.Create(new { type = "move", direction = "east" }),
    };
    request.Headers.Add("X-Training-Failure", "after-write");
    var failed = await client.SendAsync(request);
    Check((int)failed.StatusCode == 500, "after-write failure returns 500");
    CheckError(await ReadJsonAsync(failed), "SAVE_FAILED", "after-write failure");
    Check(JsonNode.DeepEquals(confirmed, await GetSessionAsync(client, id)), "GET after SAVE_FAILED keeps every confirmed field");
}

// --- P5 G2 owned: public-start win, then an action after completion changes nothing ------------
// >>> P5 G2 owned (learner: Mageshwaran)
// Fresh session from the public start (not a seeded near-finish state). Oracle for the winning
// state: fixture F06 expected state = (2,2), 2 moves, score 10, [t1], won.
var g2Created = await client.PostAsJsonAsync("/api/sessions", new { boardId = "reference" });
Check((int)g2Created.StatusCode == 201, "G2: create returns 201");
var g2Id = (await ReadJsonAsync(g2Created))["sessionId"]!.GetValue<string>();
Console.WriteLine($"  G2 session {g2Id}");

JsonNode? g2Won = null;
foreach (var direction in new[] { "east", "east", "south", "south" })
{
    var step = await MoveAsync(client, g2Id, direction);
    Check((int)step.StatusCode == 200, $"G2: {direction} returns 200");
    g2Won = await ReadJsonAsync(step);
}
Check(JsonNode.DeepEquals(g2Won!["state"], FixtureState("F06")), "G2: East/East/South/South state equals F06 (won, score 10, (2,2), 2 moves, [t1])");
Check(JsonNode.DeepEquals(g2Won, await GetSessionAsync(client, g2Id)), "G2: GET after the win equals the winning envelope");

var afterWin = await MoveAsync(client, g2Id, "north");
Check((int)afterWin.StatusCode == 409, "G2: action after completion returns 409");
CheckError(await ReadJsonAsync(afterWin), "GAME_COMPLETE", "G2: action after completion");
Check(JsonNode.DeepEquals(g2Won, await GetSessionAsync(client, g2Id)), "G2: GET after the rejected action still equals the winning envelope");
// <<< P5 G2 owned

Console.WriteLine($"PASS HTTP integration tests (session {id})");
return 0;
