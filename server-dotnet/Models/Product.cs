using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;

namespace FactoryTrack.Api.Models
{
    public class Product
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;

        [ForeignKey(nameof(Factory))]
        public int FactoryId { get; set; }

        public virtual Factory Factory { get; set; } = null!;
        public virtual ICollection<Stage> Stages { get; set; } = new HashSet<Stage>();
    }
}
