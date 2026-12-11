using System.Text.Json;
using Academy.Rules;
using Xunit;

namespace Academy.Rules.Tests;

/// <summary>
/// P5 Stage 3 verification (learner-owned). Covers rules the shared fixtures do not:
/// a full public-start game, re-entering an already collected treasure, and determinism.
/// Fixtures F01-F11 are not changed: they are shared with the TypeScript/JavaScript rules.
/// </summary>
public class RuleVerificationTests
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private static Board Board() => JsonSerializer.Deserialize<Board>(
        File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "fixtures", "board-reference.json")), Json)!;

    private static string AsJson(object value) => JsonSerializer.Serialize(value, Json);

    [Fact]
    public void PublicStartEastEastSouthSouthWinsWithScoreTen()
    {
        var board = Board();
        var state = Rules.InitialState(board);
        foreach (var direction in new[] { "east", "east", "south", "south" })
        {
            var result = Rules.EvaluateMove(board, state, new MoveAction("move", direction));
            Assert.True(result.Accepted, $"{direction} from ({state.Position.X},{state.Position.Y}) should be accepted");
            state = result.State;
        }

        Assert.Equal(new Position(2, 2), state.Position);
        Assert.Equal(2, state.MovesRemaining);
        Assert.Equal(10, state.Score);
        Assert.Equal(new[] { "t1" }, state.Collected);
        Assert.Equal("won", state.Status);
    }

    [Fact]
    public void ReenteringCollectedTreasureDoesNotScoreAgain()
    {
        var board = Board();
        // Collected t1 at (2,0), stepped West to (1,0); now steps back East onto (2,0).
        var state = new GameState(new Position(1, 0), 3, 10, new[] { "t1" }, "playing");

        var result = Rules.EvaluateMove(board, state, new MoveAction("move", "east"));

        Assert.True(result.Accepted);
        Assert.Equal(new Position(2, 0), result.State.Position);
        Assert.Equal(2, result.State.MovesRemaining); // still costs one move
        Assert.Equal(10, result.State.Score);          // not 20
        Assert.Equal(new[] { "t1" }, result.State.Collected); // recorded once
    }

    [Fact]
    public void SameInputAlwaysGivesSameOutput()
    {
        var board = Board();
        var state = Rules.InitialState(board);
        var action = new MoveAction("move", "east");

        var first = AsJson(Rules.EvaluateMove(board, state, action));
        var second = AsJson(Rules.EvaluateMove(board, state, action));

        Assert.Equal(first, second);
    }
}
