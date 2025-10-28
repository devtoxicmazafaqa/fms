namespace FactoryTrack.Api.Models
{
    public class Stage
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public int StageOrder { get; set; }
        public string Name { get; set; } = string.Empty;
    }
}
