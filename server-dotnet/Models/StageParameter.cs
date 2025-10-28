namespace FactoryTrack.Api.Models
{
    public class StageParameter
    {
        public int Id { get; set; }

        public string Name { get; set; } = string.Empty;

        public int StageId { get; set; }
        public Stage? Stage { get; set; }

        // Details about this parameter
        public string DataType { get; set; } = "string"; // e.g. "string", "number", "datetime"
        public string? DefaultValue { get; set; }

        // New optional flag for validation / seeding
        public bool IsRequired { get; set; } = false;
    }
}
